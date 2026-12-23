import math
import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from database import SessionLocal, SensorReading, Prediction, Alert, MaintenanceLog
from ml.predictor import predictor_instance
from services.health_engine import health_engine, THRESHOLDS, THRESHOLD_DISCLAIMER


class SensorService:
    def __init__(self):
        self.cached_latest = None

    def validate_and_clean_data(self, data):
        """
        Validates incoming sensor payload and handles missing/impossible values.
        """
        try:
            vx = float(data.get("vibration_x", 0.0))
            vy = float(data.get("vibration_y", 0.0))
            vz = float(data.get("vibration_z", 0.0))
        except (ValueError, TypeError):
            vx, vy, vz = 0.0, 0.0, 0.0

        # Physical clamping of impossible values
        vx = max(-50.0, min(50.0, vx))
        vy = max(-50.0, min(50.0, vy))
        vz = max(-50.0, min(50.0, vz))

        try:
            temp = float(data.get("temperature", 42.0))
        except (ValueError, TypeError):
            temp = 42.0
        temp = max(-10.0, min(150.0, temp))

        try:
            speed = float(data.get("motor_speed", 60.0))
        except (ValueError, TypeError):
            speed = 60.0
        speed = max(0.0, min(300.0, speed))

        try:
            pwm = float(data.get("pwm", 75.0))
        except (ValueError, TypeError):
            pwm = 75.0
        pwm = max(0.0, min(100.0, pwm))

        data_source = str(data.get("data_source", "ESP32" if data.get("source") == "hardware" else "SIMULATION"))

        # Calculate vibration magnitude
        mag = math.sqrt(vx**2 + vy**2 + vz**2)

        return {
            "vibration_x": round(vx, 3),
            "vibration_y": round(vy, 3),
            "vibration_z": round(vz, 3),
            "vibration_magnitude": round(mag, 3),
            "temperature": round(temp, 2),
            "motor_speed": round(speed, 1),
            "pwm": round(pwm, 1),
            "data_source": data_source,
            "timestamp": datetime.now(timezone.utc).replace(tzinfo=None)
        }

    def process_sensor_reading(self, raw_data, db: Session = None):
        """
        Full end-to-end processing pipeline for an incoming sensor reading.
        """
        cleaned = self.validate_and_clean_data(raw_data)

        should_close_db = False
        if db is None:
            db = SessionLocal()
            should_close_db = True

        try:
            # 1. Store sensor reading
            reading_record = SensorReading(
                timestamp=cleaned["timestamp"],
                vibration_x=cleaned["vibration_x"],
                vibration_y=cleaned["vibration_y"],
                vibration_z=cleaned["vibration_z"],
                vibration_magnitude=cleaned["vibration_magnitude"],
                temperature=cleaned["temperature"],
                motor_speed=cleaned["motor_speed"],
                pwm=cleaned["pwm"],
                data_source=cleaned["data_source"]
            )
            db.add(reading_record)
            db.commit()
            db.refresh(reading_record)

            # 2. Retrieve recent history for rolling context and trends
            recent_rows = (
                db.query(SensorReading)
                .order_by(SensorReading.id.desc())
                .limit(15)
                .all()
            )
            history_dicts = [r.to_dict() for r in reversed(recent_rows)]

            # 3. Level 1 Rule-based threshold evaluation
            l1_eval = health_engine.evaluate_level1_thresholds(
                cleaned["vibration_magnitude"], cleaned["temperature"]
            )
            machine_status = l1_eval["status"]

            # 4. Level 2 Trend analysis
            l2_trends = health_engine.evaluate_level2_trends(
                cleaned["vibration_magnitude"], cleaned["temperature"], history_dicts
            )

            # 5. Level 3 ML Model prediction
            ml_pred = predictor_instance.predict(cleaned, history_dicts)
            predicted_fault = ml_pred["predicted_fault"]
            confidence = ml_pred["confidence"]
            probabilities = ml_pred["probabilities"]

            # 6. Level 4 Risk scoring
            l4_risk = health_engine.calculate_level4_risk_score(
                cleaned["vibration_magnitude"],
                cleaned["temperature"],
                l2_trends,
                ml_pred,
                machine_status
            )
            risk_score = l4_risk["risk_score"]

            # 7. Level 5 Maintenance recommendation
            l5_recom = health_engine.generate_level5_recommendations(
                predicted_fault, machine_status, l2_trends, risk_score
            )

            # 8. Store prediction record
            pred_record = Prediction(
                reading_id=reading_record.id,
                timestamp=cleaned["timestamp"],
                predicted_fault=predicted_fault,
                machine_status=machine_status,
                risk_score=risk_score,
                confidence=confidence,
                recommendation=l5_recom["action_summary"],
                probabilities_json=json.dumps(probabilities)
            )
            db.add(pred_record)

            # 9. Alert generation with de-duplication
            new_alerts = []
            if machine_status in ["WARNING", "MECHANICAL FAULT", "THERMAL FAULT", "CRITICAL"] or risk_score >= 65:
                # Determine alert severity
                if machine_status == "CRITICAL" or risk_score >= 80:
                    severity = "CRITICAL"
                elif machine_status in ["MECHANICAL FAULT", "THERMAL FAULT"] or risk_score >= 65:
                    severity = "HIGH"
                else:
                    severity = "WARNING"

                alert_sensor = "VIBRATION" if cleaned["vibration_magnitude"] >= THRESHOLDS["HEALTHY_VIBRATION_MAX"] else "TEMPERATURE"
                val = cleaned["vibration_magnitude"] if alert_sensor == "VIBRATION" else cleaned["temperature"]
                thresh = THRESHOLDS["WARNING_VIBRATION_MAX"] if alert_sensor == "VIBRATION" else THRESHOLDS["WARNING_TEMPERATURE_MAX"]

                msg = (
                    f"{severity} ALERT: {predicted_fault} detected! "
                    f"Sensor {alert_sensor} = {val:.1f} (Threshold: {thresh:.1f}). "
                    f"Risk Index: {risk_score}%."
                )

                # Avoid duplicate spam within the last 5 records
                recent_alert = (
                    db.query(Alert)
                    .filter(Alert.severity == severity, Alert.status == "ACTIVE")
                    .order_by(Alert.id.desc())
                    .first()
                )

                now_naive = datetime.now(timezone.utc).replace(tzinfo=None)
                if not recent_alert or (now_naive - (recent_alert.timestamp.replace(tzinfo=None) if recent_alert.timestamp else now_naive)).total_seconds() > 30:
                    alert_obj = Alert(
                        timestamp=cleaned["timestamp"],
                        severity=severity,
                        sensor=alert_sensor,
                        value=val,
                        threshold=thresh,
                        message=msg,
                        status="ACTIVE"
                    )
                    db.add(alert_obj)
                    new_alerts.append(alert_obj)

            db.commit()

            # Build full structured result payload
            result = {
                "status": "success",
                "reading_id": reading_record.id,
                "timestamp": cleaned["timestamp"].isoformat(),
                "sensor_reading": reading_record.to_dict(),
                "machine_status": machine_status,
                "predicted_fault": predicted_fault,
                "risk_score": risk_score,
                "risk_category": l4_risk["category"],
                "risk_color": l4_risk["color"],
                "confidence": confidence,
                "probabilities": probabilities,
                "recommendation": l5_recom["action_summary"],
                "maintenance_priority": l5_recom["priority"],
                "maintenance_steps": l5_recom["steps"],
                "possible_causes": l5_recom["possible_causes"],
                "trends": l2_trends,
                "violations": l1_eval["violations"],
                "data_source": cleaned["data_source"],
                "thresholds_disclaimer": THRESHOLD_DISCLAIMER
            }

            self.cached_latest = result
            return result

        finally:
            if should_close_db:
                db.close()

    def get_latest_reading(self, db: Session):
        if self.cached_latest:
            return self.cached_latest

        reading = db.query(SensorReading).order_by(SensorReading.id.desc()).first()
        if not reading:
            # Default initial payload
            return {
                "status": "idle",
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "sensor_reading": {
                    "id": 0,
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "vibration_x": 4.2,
                    "vibration_y": 5.1,
                    "vibration_z": 8.3,
                    "vibration_magnitude": 10.61,
                    "temperature": 43.5,
                    "motor_speed": 60.0,
                    "pwm": 75.0,
                    "data_source": "SIMULATION"
                },
                "machine_status": "HEALTHY",
                "predicted_fault": "SYSTEM HEALTHY",
                "risk_score": 18,
                "risk_category": "Low Risk",
                "risk_color": "emerald",
                "confidence": 0.88,
                "probabilities": {
                    "Healthy": 0.88,
                    "Bearing Wear": 0.05,
                    "Roller Unbalance": 0.03,
                    "Misalignment": 0.02,
                    "Motor Overheating": 0.01,
                    "Critical Fault": 0.01
                },
                "recommendation": "Continue normal operation and routine monitoring.",
                "maintenance_priority": "LOW",
                "maintenance_steps": [
                    "Continue standard continuous operation.",
                    "Perform routine visual inspection and scheduled sensory log."
                ],
                "possible_causes": ["Normal steady-state continuous operation"],
                "trends": {
                    "vibration_trend": "STABLE",
                    "temperature_trend": "STABLE",
                    "vib_slope": 0.0,
                    "temp_slope": 0.0
                },
                "violations": [],
                "data_source": "SIMULATION",
                "thresholds_disclaimer": THRESHOLD_DISCLAIMER
            }

        pred = db.query(Prediction).filter(Prediction.reading_id == reading.id).first()
        pred_dict = pred.to_dict() if pred else {}

        return {
            "status": "success",
            "reading_id": reading.id,
            "timestamp": reading.timestamp.isoformat() if reading.timestamp else None,
            "sensor_reading": reading.to_dict(),
            "machine_status": pred_dict.get("machine_status", "HEALTHY"),
            "predicted_fault": pred_dict.get("predicted_fault", "SYSTEM HEALTHY"),
            "risk_score": pred_dict.get("risk_score", 20),
            "risk_category": "Low Risk" if pred_dict.get("risk_score", 20) <= 30 else "Moderate Risk",
            "confidence": pred_dict.get("confidence", 0.85),
            "probabilities": pred_dict.get("probabilities", {}),
            "recommendation": pred_dict.get("recommendation", "Continue normal operation"),
            "maintenance_priority": "LOW",
            "maintenance_steps": ["Continue standard monitoring."],
            "possible_causes": [],
            "trends": {"vibration_trend": "STABLE", "temperature_trend": "STABLE"},
            "violations": [],
            "data_source": reading.data_source,
            "thresholds_disclaimer": THRESHOLD_DISCLAIMER
        }


sensor_service = SensorService()
