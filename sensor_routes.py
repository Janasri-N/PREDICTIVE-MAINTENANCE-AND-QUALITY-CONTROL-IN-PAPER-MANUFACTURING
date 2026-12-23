from typing import Optional
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from database import get_db, SensorReading, Prediction
from services.sensor_service import sensor_service

router = APIRouter(prefix="/api", tags=["Sensors & Prediction"])


class SensorDataInput(BaseModel):
    timestamp: Optional[str] = None
    vibration_x: float = Field(..., description="Vibration on X-axis in m/s²")
    vibration_y: float = Field(..., description="Vibration on Y-axis in m/s²")
    vibration_z: float = Field(..., description="Vibration on Z-axis in m/s²")
    temperature: float = Field(..., description="Motor temperature in °C")
    motor_speed: Optional[float] = Field(60.0, description="Motor speed in RPM")
    pwm: Optional[float] = Field(75.0, description="PWM duty cycle percentage")
    data_source: Optional[str] = Field("ESP32", description="ESP32 or SIMULATION")


@router.post("/sensor-data")
def receive_sensor_data(payload: SensorDataInput, db: Session = Depends(get_db)):
    """
    Receives incoming telemetry from physical ESP32 or external sensor simulator.
    Processes reading, runs ML model, calculates risk score, generates alerts.
    """
    raw_dict = payload.model_dump()
    result = sensor_service.process_sensor_reading(raw_dict, db=db)
    return result


@router.get("/latest")
def get_latest(db: Session = Depends(get_db)):
    """
    Returns latest processed sensor reading, machine status, prediction, risk score, and trends.
    """
    return sensor_service.get_latest_reading(db)


@router.get("/history")
def get_history(limit: int = Query(60, ge=5, le=500), db: Session = Depends(get_db)):
    """
    Returns historical sensor readings and corresponding predictions for time-series charts.
    """
    rows = (
        db.query(SensorReading)
        .order_by(SensorReading.id.desc())
        .limit(limit)
        .all()
    )

    results = []
    # Reverse to return chronological order for charts
    for r in reversed(rows):
        d = r.to_dict()
        pred = db.query(Prediction).filter(Prediction.reading_id == r.id).first()
        if pred:
            d["machine_status"] = pred.machine_status
            d["predicted_fault"] = pred.predicted_fault
            d["risk_score"] = pred.risk_score
            d["confidence"] = pred.confidence
        else:
            d["machine_status"] = "HEALTHY"
            d["predicted_fault"] = "SYSTEM HEALTHY"
            d["risk_score"] = 20
            d["confidence"] = 0.85
        results.append(d)

    return results


@router.get("/prediction")
def get_latest_prediction(db: Session = Depends(get_db)):
    """
    Returns the latest AI defect prediction with class probability distribution and diagnostics.
    """
    latest_pred = db.query(Prediction).order_by(Prediction.id.desc()).first()
    if not latest_pred:
        return {
            "predicted_fault": "SYSTEM HEALTHY",
            "machine_status": "HEALTHY",
            "risk_score": 18,
            "confidence": 0.88,
            "recommendation": "Continue normal operation and routine monitoring.",
            "probabilities": {
                "Healthy": 0.88,
                "Bearing Wear": 0.05,
                "Roller Unbalance": 0.03,
                "Misalignment": 0.02,
                "Motor Overheating": 0.01,
                "Critical Fault": 0.01
            }
        }
    return latest_pred.to_dict()
