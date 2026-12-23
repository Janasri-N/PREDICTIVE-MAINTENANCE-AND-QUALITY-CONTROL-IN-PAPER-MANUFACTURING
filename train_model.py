import os
import json
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, classification_report, f1_score

try:
    from .dataset_generator import generate_synthetic_dataset, save_synthetic_dataset, DATASET_DISCLAIMER
except ImportError:  # supports running this file directly from the ml directory
    from dataset_generator import generate_synthetic_dataset, save_synthetic_dataset, DATASET_DISCLAIMER

FEATURE_COLUMNS = [
    "vibration_x",
    "vibration_y",
    "vibration_z",
    "vibration_magnitude",
    "temperature",
    "motor_speed",
    "pwm",
    "rolling_vib_mean",
    "rolling_vib_std",
    "temp_trend",
    "vib_trend"
]

TARGET_COLUMN = "fault_label"


def train_and_evaluate(dataset_csv_path=None, model_output_path=None):
    base_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(os.path.dirname(base_dir))

    if dataset_csv_path is None:
        dataset_csv_path = os.path.join(project_root, "data", "demo_dataset.csv")

    if not os.path.exists(dataset_csv_path):
        print(f"Generating synthetic dataset at {dataset_csv_path}...")
        save_synthetic_dataset(dataset_csv_path)

    print(f"Loading training dataset from: {dataset_csv_path}")
    df = pd.read_csv(dataset_csv_path)

    X = df[FEATURE_COLUMNS]
    y = df[TARGET_COLUMN]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    # Preprocessing: StandardScaler
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # 1. Random Forest (Primary Model)
    rf_model = RandomForestClassifier(
        n_estimators=100,
        max_depth=12,
        min_samples_split=4,
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train_scaled, y_train)
    rf_preds = rf_model.predict(X_test_scaled)
    rf_acc = accuracy_score(y_test, rf_preds)
    rf_f1 = f1_score(y_test, rf_preds, average="weighted")

    # 2. Decision Tree (Baseline 1)
    dt_model = DecisionTreeClassifier(max_depth=10, random_state=42)
    dt_model.fit(X_train_scaled, y_train)
    dt_preds = dt_model.predict(X_test_scaled)
    dt_acc = accuracy_score(y_test, dt_preds)
    dt_f1 = f1_score(y_test, dt_preds, average="weighted")

    # 3. Logistic Regression (Baseline 2)
    lr_model = LogisticRegression(max_iter=1000, random_state=42)
    lr_model.fit(X_train_scaled, y_train)
    lr_preds = lr_model.predict(X_test_scaled)
    lr_acc = accuracy_score(y_test, lr_preds)
    lr_f1 = f1_score(y_test, lr_preds, average="weighted")

    print("\n" + "=" * 60)
    print("MODEL PERFORMANCE COMPARISON (CPU-Friendly scikit-learn models):")
    print(f"1. Random Forest Classifier: Accuracy = {rf_acc * 100:.2f}%, F1 = {rf_f1:.4f}")
    print(f"2. Decision Tree Classifier: Accuracy = {dt_acc * 100:.2f}%, F1 = {dt_f1:.4f}")
    print(f"3. Logistic Regression:      Accuracy = {lr_acc * 100:.2f}%, F1 = {lr_f1:.4f}")
    print("=" * 60)

    report_dict = classification_report(y_test, rf_preds, output_dict=True)
    print("\nDetailed Random Forest Classification Report:")
    print(classification_report(y_test, rf_preds))

    # Feature importances
    feature_importances = dict(zip(FEATURE_COLUMNS, [round(float(x), 4) for x in rf_model.feature_importances_]))
    sorted_importances = sorted(feature_importances.items(), key=lambda x: x[1], reverse=True)
    print("\nTop Feature Importances:")
    for feat, imp in sorted_importances:
        print(f"  {feat:22s}: {imp * 100:.2f}%")

    if model_output_path is None:
        model_output_path = os.path.join(base_dir, "model.pkl")

    model_payload = {
        "model": rf_model,
        "scaler": scaler,
        "classes": list(rf_model.classes_),
        "features": FEATURE_COLUMNS,
        "accuracy": round(float(rf_acc), 4),
        "f1_score": round(float(rf_f1), 4),
        "disclaimer": DATASET_DISCLAIMER
    }

    joblib.dump(model_payload, model_output_path)
    print(f"\nModel artifact saved to: {model_output_path}")

    # Metadata JSON for frontend and API
    metadata_path = os.path.join(base_dir, "metadata.json")
    metadata = {
        "model_name": "Random Forest Classifier",
        "primary_accuracy": round(float(rf_acc), 4),
        "primary_f1": round(float(rf_f1), 4),
        "classes": list(rf_model.classes_),
        "features": FEATURE_COLUMNS,
        "feature_importances": dict(sorted_importances),
        "model_comparison": [
            {"model": "Random Forest", "accuracy": round(float(rf_acc), 4), "f1_score": round(float(rf_f1), 4)},
            {"model": "Decision Tree", "accuracy": round(float(dt_acc), 4), "f1_score": round(float(dt_f1), 4)},
            {"model": "Logistic Regression", "accuracy": round(float(lr_acc), 4), "f1_score": round(float(lr_f1), 4)}
        ],
        "dataset_samples": len(df),
        "disclaimer": DATASET_DISCLAIMER
    }

    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)
    print(f"Metadata saved to: {metadata_path}")

    return model_payload, metadata


if __name__ == "__main__":
    train_and_evaluate()
