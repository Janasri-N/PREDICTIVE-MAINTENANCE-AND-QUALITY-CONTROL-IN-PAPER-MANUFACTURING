from typing import Optional
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db, SensorReading, Prediction, Alert
from services.simulator_service import simulator_service

router = APIRouter(prefix="/api/simulation", tags=["Simulation Controls"])


class SimModeInput(BaseModel):
    mode: str = "NORMAL"  # NORMAL, BEARING FAULT, UNBALANCE, MISALIGNMENT, OVERHEATING, CRITICAL


@router.post("/start")
def start_simulation(payload: Optional[SimModeInput] = None):
    mode = payload.mode if payload else "NORMAL"
    simulator_service.start(mode)
    return {
        "status": "success",
        "message": f"Simulation engine started in mode: {mode}",
        "details": simulator_service.get_status()
    }


@router.post("/stop")
def stop_simulation():
    simulator_service.stop()
    return {
        "status": "success",
        "message": "Simulation engine stopped.",
        "details": simulator_service.get_status()
    }


@router.post("/set-mode")
def set_simulation_mode(payload: SimModeInput):
    valid_modes = ["NORMAL", "BEARING FAULT", "UNBALANCE", "MISALIGNMENT", "OVERHEATING", "CRITICAL"]
    target_mode = payload.mode.upper()
    if target_mode not in valid_modes:
        target_mode = "NORMAL"
    simulator_service.set_mode(target_mode)
    return {
        "status": "success",
        "message": f"Simulation mode updated to {target_mode}",
        "details": simulator_service.get_status()
    }


@router.get("/status")
def get_simulation_status():
    return simulator_service.get_status()


@router.post("/reset")
def reset_simulation_data(db: Session = Depends(get_db)):
    """
    Clears prototype tables for a fresh demonstration run.
    """
    db.query(Alert).delete()
    db.query(Prediction).delete()
    db.query(SensorReading).delete()
    db.commit()
    simulator_service.step_counter = 0
    return {"status": "success", "message": "Simulation database reset completed."}
