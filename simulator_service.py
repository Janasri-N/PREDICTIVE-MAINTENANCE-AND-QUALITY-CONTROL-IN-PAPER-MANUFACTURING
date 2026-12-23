import time
import math
import random
import threading
from datetime import datetime, timezone
from services.sensor_service import sensor_service

class SensorSimulator:
    def __init__(self):
        self.is_running = False
        self.mode = "NORMAL"  # NORMAL, BEARING FAULT, UNBALANCE, MISALIGNMENT, OVERHEATING, CRITICAL
        self.thread = None
        self.step_counter = 0
        self.lock = threading.Lock()
        self.data_source = "SIMULATION"

    def start(self, mode="NORMAL"):
        with self.lock:
            self.mode = mode
            self.step_counter = 0
            if not self.is_running:
                self.is_running = True
                self.thread = threading.Thread(target=self._run_loop, daemon=True)
                self.thread.start()
                print(f"[Simulator] Started in mode: {self.mode}")

    def stop(self):
        with self.lock:
            self.is_running = False
            print("[Simulator] Stopped.")

    def set_mode(self, mode):
        with self.lock:
            self.mode = mode.upper()
            self.step_counter = 0
            print(f"[Simulator] Mode changed to: {self.mode}")
            # If not running, start automatically
            if not self.is_running:
                self.is_running = True
                self.thread = threading.Thread(target=self._run_loop, daemon=True)
                self.thread.start()

    def get_status(self):
        return {
            "is_running": self.is_running,
            "mode": self.mode,
            "data_source": self.data_source,
            "step_counter": self.step_counter
        }

    def generate_reading_for_mode(self, mode, step):
        t = step * 0.3
        jitter_x = random.uniform(-0.3, 0.3)
        jitter_y = random.uniform(-0.3, 0.3)
        jitter_z = random.uniform(-0.3, 0.3)
        jitter_t = random.uniform(-0.25, 0.25)

        if mode == "NORMAL":
            # Vibration 5 - 10 m/s², Temp 38 - 46°C, Speed ~60 RPM, PWM 75%
            vx = 4.2 + 0.6 * math.sin(t * 1.2) + jitter_x
            vy = 4.5 + 0.7 * math.cos(t * 1.2) + jitter_y
            vz = 4.8 + 0.5 * math.sin(t * 0.8) + jitter_z
            temp = 42.0 + 1.2 * math.sin(t * 0.05) + jitter_t
            speed = 60.0 + random.uniform(-0.5, 0.5)
            pwm = 75.0

        elif mode == "BEARING FAULT":
            # Vibration gradually ramps from ~8.5 up to 16.8 m/s², Temp gradually climbs
            progress = min(1.0, step / 30.0)  # ramps up over 30 ticks
            base_vib = 8.5 + (progress * 8.0) # 8.5 -> 16.5
            impact_spike = 2.2 if (step % 4 == 0) else 0.0

            vx = (base_vib * 0.55) + 1.2 * math.sin(t * 3.5) + impact_spike + jitter_x
            vy = (base_vib * 0.60) + 1.4 * math.cos(t * 3.5) + impact_spike + jitter_y
            vz = (base_vib * 0.45) + 0.8 * math.sin(t * 2.0) + jitter_z
            temp = 43.0 + (progress * 9.5) + jitter_t  # 43°C -> 52.5°C
            speed = 59.2 - (progress * 1.5)
            pwm = 76.0

        elif mode == "UNBALANCE":
            # High periodic vibration, repeated peaks on radial planes, stable temp
            pulse = math.sin(t * 2.5)
            vx = 8.5 + 4.8 * pulse + jitter_x
            vy = 8.2 + 4.5 * math.cos(t * 2.5) + jitter_y
            vz = 3.8 + 0.6 * math.sin(t * 0.5) + jitter_z
            temp = 44.0 + 1.0 * math.sin(t * 0.1) + jitter_t
            speed = 58.5 + 1.2 * pulse
            pwm = 75.0

        elif mode == "MISALIGNMENT":
            # Elevated vibration with prominent axial Z component and 2X harmonic
            vx = 7.0 + 2.2 * math.sin(t * 2.0) + jitter_x
            vy = 7.2 + 2.0 * math.cos(t * 2.0) + jitter_y
            vz = 9.2 + 4.1 * math.sin(t * 4.0) + jitter_z  # Heavy axial displacement
            temp = 48.5 + 1.5 * math.sin(t * 0.1) + jitter_t
            speed = 58.0 + random.uniform(-0.8, 0.8)
            pwm = 77.0

        elif mode == "OVERHEATING":
            # Temperature gradually increases above 55°C (climbing to 68°C), vibration moderate
            progress = min(1.0, step / 25.0)
            temp = 48.0 + (progress * 22.0) + jitter_t  # 48 -> 70°C
            vx = 4.8 + 0.8 * math.sin(t) + jitter_x
            vy = 5.0 + 0.7 * math.cos(t) + jitter_y
            vz = 4.6 + 0.6 * math.sin(t * 0.8) + jitter_z
            speed = 57.0 - (progress * 4.0)  # Thermal resistance slows motor
            pwm = 75.0

        elif mode == "CRITICAL":
            # Extreme compound: high vibration > 17 m/s² AND temperature > 58°C
            vx = 11.0 + 3.8 * math.sin(t * 3.0) + random.uniform(-1.0, 1.0)
            vy = 11.5 + 4.2 * math.cos(t * 3.0) + random.uniform(-1.0, 1.0)
            vz = 10.2 + 3.5 * math.sin(t * 2.5) + random.uniform(-1.0, 1.0)
            temp = 59.5 + min(12.0, step * 0.4) + jitter_t
            speed = 52.0 + random.uniform(-2.5, 2.5)
            pwm = 78.0

        else:
            vx, vy, vz, temp, speed, pwm = 4.2, 4.5, 4.8, 42.0, 60.0, 75.0

        return {
            "vibration_x": round(float(vx), 2),
            "vibration_y": round(float(vy), 2),
            "vibration_z": round(float(vz), 2),
            "temperature": round(float(temp), 1),
            "motor_speed": round(float(speed), 1),
            "pwm": round(float(pwm), 1),
            "data_source": "SIMULATION"
        }

    def _run_loop(self):
        while self.is_running:
            try:
                with self.lock:
                    curr_mode = self.mode
                    step = self.step_counter
                    self.step_counter += 1

                payload = self.generate_reading_for_mode(curr_mode, step)
                sensor_service.process_sensor_reading(payload)
                time.sleep(1.5)
            except Exception as e:
                print(f"[Simulator] Error in run loop: {e}")
                time.sleep(2.0)


simulator_service = SensorSimulator()
