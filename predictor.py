import os
import joblib
import json
import math
import numpy as np
import pandas as pd

MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "model.pkl")
METADATA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "metadata.json")

LABEL_MAPPING = {
    "Healthy": "SYSTEM HEALTHY",
    "Bearing Wear": "BEARING FAULT RISK",
    "Roller Unbalance": "ROLLER UNBALANCE RISK",
    "Misalignment": "SHAFT / ROLLER MISALIGNMENT RISK",
    "Motor Overheating": "MOTOR OVERHEAT WARNING",
    "Critical Fault": "CRITICAL MACHINE CONDITION"
}

RECOMMENDED_ACTIONS = {
    "SYSTEM HEALTHY": "Continue normal operation and routine monitoring.",
    "BEARING FAULT RISK": "Inspect bearing lubrication, wear, alignment and bearing condition.",
    "ROLLER UNBALANCE RISK": "Inspect roller balance, mounting and alignment.",
    "SHAFT / ROLLER MISALIGNMENT RISK": "Inspect shaft alignment, coupling and roller positioning.",
    "MOTOR OVERHEAT WARNING": "Reduce load, inspect motor ventilation and check for excessive friction.",
    "CRITICAL MACHINE CONDITION": "Stop or isolate the machine and perform maintenance inspection."
}


class DefectPredictor:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.classes = []
        self.features = []
        self.metadata = {}
        self.is_loaded = False
        self._load_model()

    def _load_model(self):
        try:
            if os.path.exists(MODEL_PATH):
                payload = joblib.load(MODEL_PATH)
                self.model = payload["model"]
                self.scaler = payload["scaler"]
                self.classes = payload["classes"]
                self.features = payload["features"]
                self.is_loaded = True
                print("[DefectPredictor] Successfully loaded Random Forest model artifact.")
            else:
                print(f"[DefectPredictor] Warning: {MODEL_PATH} not found. Running with heuristic fallback.")

            if os.path.exists(METADATA_PATH):
                with open(METADATA_PATH, "r") as f:
                    self.metadata = json.load(f)
        except Exception as e:
            print(f"[DefectPredictor] Error loading model: {e}")
            self.is_loaded = False

    def extract_features(self, current, history_records=None):
        """
        Calculates rolling statistics and linear trends from historical context.
        """
        vx = float(current.get("vibration_x", 0.0))
        vy = float(current.get("vibration_y", 0.0))
        vz = float(current.get("vibration_z", 0.0))
        mag = float(current.get("vibration_magnitude", math.sqrt(vx**2 + vy**2 + vz**2)))
        temp = float(current.get("temperature", 40.0))
        speed = float(current.get("motor_speed", 60.0))
        pwm = float(current.get("pwm", 75.0))

        # Default rolling values
        rolling_mean = mag
        rolling_std = 0.3
        temp_trend = 0.0
        vib_trend = 0.0

        if history_records and len(history_records) >= 3:
            recent_vibs = [r.get("vibration_magnitude", 8.0) for r in history_records[-10:]] + [mag]
            recent_temps = [r.get("temperature", 42.0) for r in history_records[-10:]] + [temp]

            rolling_mean = float(np.mean(recent_vibs))
            rolling_std = float(np.std(recent_vibs)) if len(recent_vibs) > 1 else 0.3

            # Linear slope calculation
            x_axis = np.arange(len(recent_vibs))
            if len(recent_vibs) >= 3:
                vib_slope, _ = np.polyfit(x_axis, recent_vibs, 1)
                vib_trend = float(vib_slope)

            x_axis_t = np.arange(len(recent_temps))
            if len(recent_temps) >= 3:
                temp_slope, _ = np.polyfit(x_axis_t, recent_temps, 1)
                temp_trend = float(temp_slope)

        feature_dict = {
            "vibration_x": vx,
            "vibration_y": vy,
            "vibration_z": vz,
            "vibration_magnitude": mag,
            "temperature": temp,
            "motor_speed": speed,
            "pwm": pwm,
            "rolling_vib_mean": rolling_mean,
            "rolling_vib_std": rolling_std,
            "temp_trend": temp_trend,
            "vib_trend": vib_trend
        }
        return feature_dict

    def predict(self, current, history_records=None):
        features = self.extract_features(current, history_records)

        # Standard class probabilities map
        probabilities = {
            "Healthy": 0.0,
            "Bearing Wear": 0.0,
            "Roller Unbalance": 0.0,
            "Misalignment": 0.0,
            "Motor Overheating": 0.0,
            "Critical Fault": 0.0
        }

        if self.is_loaded and self.model is not None and self.scaler is not None:
            ordered_features = [features[feat] for feat in self.features]
            X_df = pd.DataFrame([ordered_features], columns=self.features)
            X_scaled = self.scaler.transform(X_df)

            raw_pred_class = self.model.predict(X_scaled)[0]
            raw_probas = self.model.predict_proba(X_scaled)[0]

            for cls_name, prob in zip(self.classes, raw_probas):
                if cls_name in probabilities:
                    probabilities[cls_name] = round(float(prob), 4)

            # Realistic confidence clamp: never display 100% operational certainty
            max_prob = float(np.max(raw_probas))
            confidence = round(min(0.96, max(0.55, max_prob * 0.95)), 2)
            predicted_fault = LABEL_MAPPING.get(raw_pred_class, "SYSTEM HEALTHY")

        else:
            # Physics-based heuristic fallback if model file is missing
            mag = features["vibration_magnitude"]
            temp = features["temperature"]

            if mag > 16.0 and temp > 56.0:
                raw_pred_class = "Critical Fault"
                probabilities["Critical Fault"] = 0.85
                probabilities["Bearing Wear"] = 0.10
                probabilities["Motor Overheating"] = 0.05
            elif temp > 55.0:
                raw_pred_class = "Motor Overheating"
                probabilities["Motor Overheating"] = 0.88
                probabilities["Critical Fault"] = 0.08
                probabilities["Healthy"] = 0.04
            elif mag > 15.0:
                if features["vibration_z"] > (features["vibration_x"] * 1.2):
                    raw_pred_class = "Misalignment"
                    probabilities["Misalignment"] = 0.82
                    probabilities["Roller Unbalance"] = 0.12
                else:
                    raw_pred_class = "Roller Unbalance"
                    probabilities["Roller Unbalance"] = 0.80
                    probabilities["Bearing Wear"] = 0.15
            elif mag > 12.0 or features["vib_trend"] > 0.2:
                raw_pred_class = "Bearing Wear"
                probabilities["Bearing Wear"] = 0.78
                probabilities["Healthy"] = 0.15
            else:
                raw_pred_class = "Healthy"
                probabilities["Healthy"] = 0.92
                probabilities["Bearing Wear"] = 0.05

            predicted_fault = LABEL_MAPPING[raw_pred_class]
            confidence = 0.86

        action = RECOMMENDED_ACTIONS.get(predicted_fault, "Continue normal monitoring.")

        return {
            "predicted_fault": predicted_fault,
            "raw_class": raw_pred_class,
            "confidence": confidence,
            "probabilities": probabilities,
            "recommendation": action,
            "extracted_features": {k: round(v, 2) for k, v in features.items()}
        }


# Singleton instance
predictor_instance = DefectPredictor()
