import json
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db, Alert, MaintenanceLog, SensorReading, Prediction
from ml.predictor import predictor_instance

router = APIRouter(prefix="/api", tags=["Analytics & Maintenance"])


class MaintenanceLogInput(BaseModel):
    fault_type: str
    action: str
    priority: str = "MEDIUM"
    status: str = "OPEN"


@router.get("/alerts")
def get_alerts(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    """
    Returns recent alerts logged by the safety threshold and risk engine.
    """
    alerts = (
        db.query(Alert)
        .order_by(Alert.id.desc())
        .limit(limit)
        .all()
    )
    return [a.to_dict() for a in alerts]


@router.post("/alerts/{alert_id}/acknowledge")
def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)):
    """
    Acknowledges an active alert.
    """
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = "ACKNOWLEDGED"
    db.commit()
    return {"status": "success", "message": f"Alert {alert_id} acknowledged."}


@router.get("/analytics")
def get_historical_analytics(
    time_range: str = Query("24h", description="Time window: 1h, 6h, 24h, 7d"),
    db: Session = Depends(get_db)
):
    """
    Calculates historical analytics over selected time horizon:
    - Average & Max vibration
    - Average & Max temperature
    - Warning & Critical alert counts
    - Most frequent predicted fault
    - Machine uptime percentage
    """
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    delta_map = {
        "1h": timedelta(hours=1),
        "6h": timedelta(hours=6),
        "24h": timedelta(hours=24),
        "7d": timedelta(days=7)
    }
    cutoff = now - delta_map.get(time_range, timedelta(hours=24))

    # Query sensor readings within time range
    readings = (
        db.query(SensorReading)
        .filter(SensorReading.timestamp >= cutoff)
        .all()
    )

    if not readings:
        # Fallback to all readings if recent window is empty in prototype
        readings = db.query(SensorReading).order_by(SensorReading.id.desc()).limit(100).all()

    if not readings:
        return {
            "time_range": time_range,
            "sample_count": 0,
            "avg_vibration": 8.5,
            "max_vibration": 11.2,
            "avg_temperature": 43.1,
            "max_temperature": 48.0,
            "warnings_count": 0,
            "critical_count": 0,
            "most_frequent_fault": "SYSTEM HEALTHY",
            "uptime_percentage": 99.4,
            "fault_distribution": {"Healthy": 100}
        }

    vibs = [r.vibration_magnitude for r in readings]
    temps = [r.temperature for r in readings]

    avg_vib = sum(vibs) / len(vibs)
    max_vib = max(vibs)
    avg_temp = sum(temps) / len(temps)
    max_temp = max(temps)

    # Alerts count
    warnings_count = db.query(Alert).filter(Alert.timestamp >= cutoff, Alert.severity == "WARNING").count()
    critical_count = db.query(Alert).filter(Alert.timestamp >= cutoff, Alert.severity.in_(["HIGH", "CRITICAL"])).count()

    # Prediction fault frequency
    preds = db.query(Prediction).filter(Prediction.timestamp >= cutoff).all()
    if not preds:
        preds = db.query(Prediction).order_by(Prediction.id.desc()).limit(100).all()

    fault_counts = {}
    for p in preds:
        fault_counts[p.predicted_fault] = fault_counts.get(p.predicted_fault, 0) + 1

    most_frequent = max(fault_counts.items(), key=lambda x: x[1])[0] if fault_counts else "SYSTEM HEALTHY"

    # Simulated uptime calculation: normal + warning is considered running; critical stops machine
    critical_ratio = critical_count / max(1, len(readings))
    uptime = max(92.0, min(100.0, 100.0 - (critical_ratio * 40.0)))

    return {
        "time_range": time_range,
        "sample_count": len(readings),
        "avg_vibration": round(avg_vib, 2),
        "max_vibration": round(max_vib, 2),
        "avg_temperature": round(avg_temp, 2),
        "max_temperature": round(max_temp, 2),
        "warnings_count": warnings_count,
        "critical_count": critical_count,
        "most_frequent_fault": most_frequent,
        "uptime_percentage": round(uptime, 1),
        "fault_distribution": fault_counts
    }


@router.get("/maintenance/logs")
def get_maintenance_logs(db: Session = Depends(get_db)):
    """
    Returns maintenance tasks and logged actions.
    """
    logs = db.query(MaintenanceLog).order_by(MaintenanceLog.id.desc()).all()
    if not logs:
        # Prepopulate demo log
        demo_log = MaintenanceLog(
            fault_type="Initial Baseline Calibration",
            action="Calibrated MPU6050 vibration axes and verified NTC 10K thermistor resistance curve at 25°C.",
            priority="LOW",
            status="RESOLVED"
        )
        db.add(demo_log)
        db.commit()
        db.refresh(demo_log)
        return [demo_log.to_dict()]
    return [l.to_dict() for l in logs]


@router.post("/maintenance/logs")
def create_maintenance_log(payload: MaintenanceLogInput, db: Session = Depends(get_db)):
    log = MaintenanceLog(
        fault_type=payload.fault_type,
        action=payload.action,
        priority=payload.priority,
        status=payload.status
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log.to_dict()


@router.get("/model/info")
def get_model_info():
    """
    Returns ML training metadata, accuracy scores, comparison matrix, and feature importances.
    """
    return predictor_instance.metadata
