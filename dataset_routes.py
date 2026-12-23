import os, json, uuid
import pandas as pd
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from sqlalchemy.orm import Session
from database import get_db, DatasetAsset, User
from routes.auth_routes import admin_user

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data", "uploads")
REQUIRED = ["vibration_x","vibration_y","vibration_z","vibration_magnitude","temperature","motor_speed","pwm","rolling_vib_mean","rolling_vib_std","temp_trend","vib_trend","fault_label"]

@router.get("")
def list_datasets(db: Session = Depends(get_db), admin: User = Depends(admin_user)):
    rows = db.query(DatasetAsset).order_by(DatasetAsset.id.desc()).all()
    return [{"id":r.id,"filename":r.filename,"row_count":r.row_count,"columns":json.loads(r.columns_json),"uploaded_by":r.uploaded_by,"created_at":r.created_at.isoformat() if r.created_at else None} for r in rows]

@router.post("/upload")
def upload_dataset(file: UploadFile = File(...), db: Session = Depends(get_db), admin: User = Depends(admin_user)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a .csv dataset file")
    os.makedirs(DATA_DIR, exist_ok=True)
    safe_name = os.path.basename(file.filename).replace(" ", "_")[:100]
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    path = os.path.join(DATA_DIR, stored_name)
    data = file.file.read(25 * 1024 * 1024 + 1)
    if len(data) > 25 * 1024 * 1024: raise HTTPException(status_code=413, detail="CSV must be smaller than 25 MB")
    try:
        import io
        df = pd.read_csv(io.BytesIO(data))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not read CSV: {e}")
    missing = [c for c in REQUIRED if c not in df.columns]
    if missing: raise HTTPException(status_code=400, detail={"message":"Dataset columns do not match the training pipeline", "missing_columns":missing,"required_columns":REQUIRED})
    if len(df) < 24: raise HTTPException(status_code=400, detail="Dataset must contain at least 24 rows for a stratified train/test split")
    if df[REQUIRED].isnull().any().any(): raise HTTPException(status_code=400, detail="Required columns contain empty values; clean the CSV and upload again")
    if df["fault_label"].nunique() < 2: raise HTTPException(status_code=400, detail="Dataset must contain at least two fault_label classes")
    class_counts = df["fault_label"].value_counts()
    if int(class_counts.min()) < 4: raise HTTPException(status_code=400, detail="Each fault_label class must contain at least 4 rows for reliable stratified splitting")
    try:
        df[REQUIRED[:-1]] = df[REQUIRED[:-1]].apply(pd.to_numeric, errors="raise")
    except Exception:
        raise HTTPException(status_code=400, detail="All feature columns must contain numeric values")
    with open(path,"wb") as f: f.write(data)
    asset = DatasetAsset(filename=safe_name, stored_path=path, row_count=int(len(df)), columns_json=json.dumps(list(df.columns)), uploaded_by=admin.id)
    db.add(asset); db.commit(); db.refresh(asset)
    return {"id":asset.id,"filename":asset.filename,"row_count":asset.row_count,"columns":list(df.columns),"classes":sorted(df["fault_label"].astype(str).unique().tolist()),"message":"Dataset validated and stored. You can now train the model using this dataset."}

@router.post("/{dataset_id}/train")
def train_dataset(dataset_id: int, db: Session = Depends(get_db), admin: User = Depends(admin_user)):
    asset = db.query(DatasetAsset).filter(DatasetAsset.id == dataset_id).first()
    if not asset or not os.path.isfile(asset.stored_path): raise HTTPException(status_code=404, detail="Dataset not found")
    try:
        from ml.train_model import train_and_evaluate
        _, metadata = train_and_evaluate(dataset_csv_path=asset.stored_path)
        # Refresh prediction service model after training without restarting backend.
        from ml.predictor import predictor_instance
        predictor_instance._load_model()
        return {"message":"Model trained successfully", "dataset":asset.filename,"metrics":metadata}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Training failed: {str(e)}")
