import math
import numpy as np

# Configurable prototype engineering thresholds
# NOT universal paper-mill safety limits
THRESHOLDS = {
    "HEALTHY_VIBRATION_MAX": 12.0,   # m/s²
    "HEALTHY_TEMPERATURE_MAX": 50.0, # °C
    "WARNING_VIBRATION_MAX": 15.0,   # m/s²
    "WARNING_TEMPERATURE_MAX": 55.0, # °C
    "MECHANICAL_FAULT_VIB": 15.0,    # m/s²
    "THERMAL_FAULT_TEMP": 55.0,      # °C
    "CRITICAL_VIBRATION": 18.0,      # m/s²
    "CRITICAL_TEMPERATURE": 62.0     # °C
}

THRESHOLD_DISCLAIMER = (
    "NOTE: These thresholds are prototype engineering thresholds calibrated for the DC gear motor "
    "and paper-mill roller simulation rig, not universal paper-mill safety limits."
)

RISK_DISCLAIMER = (
    "DISCLAIMER: Machine Risk Score is an algorithmic prototype index (0-100) combining sensor physics, "
    "trend telemetry, and ML defect inference. It is not a certified industrial safety metric."
)


class MachineHealthEngine:
    def __init__(self):
        self.abnormal_duration_counter = 0

    def evaluate_level1_thresholds(self, vibration_mag, temperature):
        """
        Level 1: Rule-Based Threshold Monitoring
        """
        is_vib_warning = THRESHOLDS["HEALTHY_VIBRATION_MAX"] <= vibration_mag <= THRESHOLDS["WARNING_VIBRATION_MAX"]
        is_temp_warning = THRESHOLDS["HEALTHY_TEMPERATURE_MAX"] <= temperature <= THRESHOLDS["WARNING_TEMPERATURE_MAX"]

        is_mech_fault = vibration_mag > THRESHOLDS["MECHANICAL_FAULT_VIB"]
        is_thermal_fault = temperature > THRESHOLDS["THERMAL_FAULT_TEMP"]
        is_critical = (vibration_mag >= THRESHOLDS["CRITICAL_VIBRATION"]) or (temperature >= THRESHOLDS["CRITICAL_TEMPERATURE"])

        if is_critical or (is_mech_fault and is_thermal_fault):
            status = "CRITICAL"
        elif is_mech_fault:
            status = "MECHANICAL FAULT"
        elif is_thermal_fault:
            status = "THERMAL FAULT"
        elif is_vib_warning or is_temp_warning:
            status = "WARNING"
        else:
            status = "HEALTHY"

        violations = []
        if vibration_mag >= THRESHOLDS["WARNING_VIBRATION_MAX"]:
            violations.append(f"Vibration magnitude ({vibration_mag:.1f} m/s²) exceeds fault limit ({THRESHOLDS['WARNING_VIBRATION_MAX']} m/s²)")
        elif vibration_mag >= THRESHOLDS["HEALTHY_VIBRATION_MAX"]:
            violations.append(f"Vibration magnitude ({vibration_mag:.1f} m/s²) in warning band ({THRESHOLDS['HEALTHY_VIBRATION_MAX']}-{THRESHOLDS['WARNING_VIBRATION_MAX']} m/s²)")

        if temperature >= THRESHOLDS["WARNING_TEMPERATURE_MAX"]:
            violations.append(f"Motor temperature ({temperature:.1f}°C) exceeds thermal fault limit ({THRESHOLDS['WARNING_TEMPERATURE_MAX']}°C)")
        elif temperature >= THRESHOLDS["HEALTHY_TEMPERATURE_MAX"]:
            violations.append(f"Motor temperature ({temperature:.1f}°C) in warning band ({THRESHOLDS['HEALTHY_TEMPERATURE_MAX']}-{THRESHOLDS['WARNING_TEMPERATURE_MAX']}°C)")

        return {
            "status": status,
            "violations": violations
        }

    def evaluate_level2_trends(self, current_mag, current_temp, history_records):
        """
        Level 2: Early Warning & Trend Analysis
        Analyzes historical sequences (e.g., 8.2 -> 9.1 -> 10.4 -> 11.7 -> 13.2)
        """
        vib_trend = "STABLE"
        temp_trend = "STABLE"
        vib_slope = 0.0
        temp_slope = 0.0

        if history_records and len(history_records) >= 3:
            recent_vibs = [r.get("vibration_magnitude", 8.0) for r in history_records[-6:]] + [current_mag]
            recent_temps = [r.get("temperature", 42.0) for r in history_records[-6:]] + [current_temp]

            x_axis = np.arange(len(recent_vibs))
            vib_slope, _ = np.polyfit(x_axis, recent_vibs, 1)
            temp_slope, _ = np.polyfit(x_axis, recent_temps, 1)

            # Vibration Trend categorization
            if vib_slope > 0.45:
                vib_trend = "RAPIDLY INCREASING"
            elif vib_slope > 0.12:
                vib_trend = "INCREASING"
            elif vib_slope < -0.2:
                vib_trend = "DECREASING"
            else:
                vib_trend = "STABLE"

            # Temperature Trend categorization
            if temp_slope > 0.4:
                temp_trend = "RAPIDLY INCREASING"
            elif temp_slope > 0.1:
                temp_trend = "INCREASING"
            elif temp_slope < -0.2:
                temp_trend = "DECREASING"
            else:
                temp_trend = "STABLE"

        return {
            "vibration_trend": vib_trend,
            "temperature_trend": temp_trend,
            "vib_slope": round(float(vib_slope), 3),
            "temp_slope": round(float(temp_slope), 3)
        }

    def calculate_level4_risk_score(self, vibration_mag, temperature, trends, ml_output, machine_status):
        """
        Level 4: Comprehensive Multi-Factor Risk Score (0 - 100)
        Factors:
        - Current vibration
        - Current temperature
        - Vibration trend
        - Temperature trend
        - ML predicted fault
        - Duration of abnormal operation
        """
        score = 0.0

        # 1. Vibration factor (0 to 35)
        if vibration_mag <= 10.0:
            vib_score = (vibration_mag / 10.0) * 12.0
        elif vibration_mag <= 15.0:
            vib_score = 12.0 + ((vibration_mag - 10.0) / 5.0) * 15.0
        else:
            vib_score = 27.0 + min(8.0, ((vibration_mag - 15.0) / 5.0) * 8.0)
        score += vib_score

        # 2. Temperature factor (0 to 30)
        if temperature <= 45.0:
            temp_score = (temperature / 45.0) * 10.0
        elif temperature <= 55.0:
            temp_score = 10.0 + ((temperature - 45.0) / 10.0) * 12.0
        else:
            temp_score = 22.0 + min(8.0, ((temperature - 55.0) / 15.0) * 8.0)
        score += temp_score

        # 3. Vibration trend penalty (0 to 12)
        v_trend = trends.get("vibration_trend", "STABLE")
        if v_trend == "RAPIDLY INCREASING":
            score += 12.0
        elif v_trend == "INCREASING":
            score += 7.0

        # 4. Temperature trend penalty (0 to 10)
        t_trend = trends.get("temperature_trend", "STABLE")
        if t_trend == "RAPIDLY INCREASING":
            score += 10.0
        elif t_trend == "INCREASING":
            score += 5.0

        # 5. ML fault weight penalty (0 to 15)
        predicted_fault = ml_output.get("predicted_fault", "SYSTEM HEALTHY")
        if predicted_fault == "CRITICAL MACHINE CONDITION":
            score += 15.0
        elif predicted_fault in ["BEARING FAULT RISK", "ROLLER UNBALANCE RISK", "SHAFT / ROLLER MISALIGNMENT RISK"]:
            score += 10.0
        elif predicted_fault == "MOTOR OVERHEAT WARNING":
            score += 9.0

        # 6. Abnormal operation duration tracking
        if machine_status in ["WARNING", "MECHANICAL FAULT", "THERMAL FAULT", "CRITICAL"]:
            self.abnormal_duration_counter = min(self.abnormal_duration_counter + 1, 20)
            score += (self.abnormal_duration_counter * 0.4)
        else:
            self.abnormal_duration_counter = max(0, self.abnormal_duration_counter - 1)

        # Clamp 0-100
        risk_int = int(round(min(100.0, max(0.0, score))))

        if risk_int <= 30:
            risk_category = "Low Risk"
            risk_color = "emerald"
        elif risk_int <= 60:
            risk_category = "Moderate Risk"
            risk_color = "amber"
        elif risk_int <= 80:
            risk_category = "High Risk"
            risk_color = "orange"
        else:
            risk_category = "Critical Risk"
            risk_color = "rose"

        return {
            "risk_score": risk_int,
            "category": risk_category,
            "color": risk_color,
            "disclaimer": RISK_DISCLAIMER
        }

    def generate_level5_recommendations(self, predicted_fault, machine_status, trends, risk_score):
        """
        Level 5: Intelligent Maintenance Actionable Steps & Priority
        """
        steps = []
        possible_causes = []

        if risk_score >= 81 or machine_status == "CRITICAL" or predicted_fault == "CRITICAL MACHINE CONDITION":
            priority = "CRITICAL"
            possible_causes = ["Severe mechanical fatigue", "Thermal runaway", "Imminent bearing seizure", "Unbalanced rotor resonance"]
            steps = [
                "Immediately isolate motor drive power (GPIO 14 PWM cut-off).",
                "Lockout/Tagout (LOTO) roller drive section for emergency inspection.",
                "Inspect bearing raceway for spalling, pitting, or metal shavings.",
                "Measure shaft runout with dial gauge across drive and non-drive ends.",
                "Verify thermal insulation and thermistor calibration prior to restart."
            ]

        elif predicted_fault == "BEARING FAULT RISK" or (trends["vibration_trend"] == "INCREASING" and machine_status in ["WARNING", "MECHANICAL FAULT"]):
            priority = "HIGH" if risk_score > 60 else "MEDIUM"
            possible_causes = ["Bearing lubrication degradation", "Outer/inner ring micro-wear", "High-frequency rolling contact friction"]
            steps = [
                "Inspect bearing grease/lubrication condition and replenish specified grease grade.",
                "Check bearing housing mounting bolts for loosening or play.",
                "Listen with acoustic sensor or stethoscope for bearing cage clicking or grinding.",
                "Verify shaft coaxial alignment with motor coupling.",
                "Schedule planned replacement during upcoming scheduled maintenance window."
            ]

        elif predicted_fault == "ROLLER UNBALANCE RISK":
            priority = "HIGH" if risk_score > 60 else "MEDIUM"
            possible_causes = ["Uneven roller mass distribution", "Debris buildup on paper contact roller surface", "Eccentric journal mounting"]
            steps = [
                "Clean roller surface to remove accumulated paper pulp or residue.",
                "Conduct static and dynamic two-plane balance check.",
                "Inspect roller mounting brackets and pillow block bearing seats.",
                "Verify motor shaft coupling concentricity."
            ]

        elif predicted_fault == "SHAFT / ROLLER MISALIGNMENT RISK":
            priority = "HIGH" if risk_score > 60 else "MEDIUM"
            possible_causes = ["Angular or parallel shaft misalignment", "Flexible coupling wear", "Thermal growth offset"]
            steps = [
                "Perform laser alignment or reverse-indicator dial gauge measurement.",
                "Inspect elastomer insert in shaft coupling for wear or shear.",
                "Check motor mounting shims and tighten foundation bolts to specified torque.",
                "Verify axial thrust play on motor shaft."
            ]

        elif predicted_fault == "MOTOR OVERHEAT WARNING" or machine_status == "THERMAL FAULT":
            priority = "HIGH"
            possible_causes = ["Inadequate motor ventilation", "Continuous overload on gear drive", "Internal coil thermal buildup", "Ambient temperature elevation"]
            steps = [
                "Reduce motor PWM duty cycle or load immediately.",
                "Inspect motor cooling vents and remove paper dust/debris.",
                "Verify free mechanical rotation of roller by hand with power disconnected.",
                "Check L298N driver heatsink temperature and motor supply current."
            ]

        else:
            priority = "LOW"
            possible_causes = ["Normal steady-state continuous operation"]
            steps = [
                "Continue standard continuous operation.",
                "Perform routine visual inspection and scheduled sensory log.",
                "Maintain baseline automated trend monitoring."
            ]

        return {
            "priority": priority,
            "possible_causes": possible_causes,
            "steps": steps,
            "action_summary": steps[0] if steps else "Continue routine monitoring."
        }


# Singleton engine instance
health_engine = MachineHealthEngine()
