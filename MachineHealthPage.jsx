import React from "react";
import {
  Cpu,
  Layers,
  Thermometer,
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Wrench,
  Gauge,
  Sliders
} from "lucide-react";

export default function MachineHealthPage({ telemetry }) {
  const sensor = telemetry?.sensor_reading || {};
  const status = telemetry?.machine_status || "HEALTHY";
  const riskScore = telemetry?.risk_score ?? 18;
  const predictedFault = telemetry?.predicted_fault || "SYSTEM HEALTHY";
  const confidence = telemetry?.confidence ? Math.round(telemetry.confidence * 100) : 88;

  // Component health state indicators
  const isBearingWear = predictedFault.includes("BEARING");
  const isUnbalance = predictedFault.includes("UNBALANCE");
  const isMisalignment = predictedFault.includes("MISALIGNMENT");
  const isOverheat = predictedFault.includes("OVERHEAT") || sensor.temperature > 55;
  const isCritical = status === "CRITICAL" || predictedFault.includes("CRITICAL");

  const getSubsystemStatus = (hasFault, warnCondition) => {
    if (isCritical || hasFault) {
      return { label: "FAULT RISK", color: "#f43f5e", bg: "rgba(244, 63, 94, 0.15)" };
    }
    if (warnCondition) {
      return { label: "WARNING", color: "#f59e0b", bg: "rgba(245, 158, 11, 0.15)" };
    }
    return { label: "OPTIMAL", color: "#10b981", bg: "rgba(16, 185, 129, 0.15)" };
  };

  const motorSub = getSubsystemStatus(isOverheat, sensor.temperature > 50);
  const bearingSub = getSubsystemStatus(isBearingWear, sensor.vibration_magnitude > 12);
  const couplingSub = getSubsystemStatus(isMisalignment, sensor.vibration_z > 8.0);
  const rollerSub = getSubsystemStatus(isUnbalance, sensor.vibration_magnitude > 14);

  return (
    <div className="page-body">
      {/* SECTION 14: MACHINE HEALTH SUMMARY PANEL */}
      <div className="industrial-card" style={{ background: "linear-gradient(135deg, #131c2e 0%, #17243c 100%)" }}>
        <div className="card-header-row">
          <div>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "#f8fafc" }}>
              Machine Health Digital Twin & Subsystem Diagnostics
            </div>
            <div style={{ fontSize: "13px", color: "var(--text-dim)" }}>
              Continuous structural & thermal inspection of prototype roller station
            </div>
          </div>
          <div className={`status-pill ${status === "HEALTHY" ? "pill-healthy" : status === "WARNING" ? "pill-warning" : "pill-critical"}`}>
            {status}
          </div>
        </div>

        <div className="card-grid-4" style={{ marginTop: 20 }}>
          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Machine Identity</div>
            <div style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-main)", marginTop: 4 }}>
              Paper Mill Roller Prototype
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
              Section: Calender/Press Roll Sim
            </div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Motor Drive Unit</div>
            <div style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-main)", marginTop: 4 }}>
              12 V DC Gear Motor
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
              Driver: L298N H-Bridge Dual Channel
            </div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Operating Speed</div>
            <div className="mono" style={{ fontSize: "18px", fontWeight: 700, color: "#06b6d4", marginTop: 4 }}>
              {sensor.motor_speed?.toFixed(0) || "60"} RPM
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
              PWM Duty: {sensor.pwm?.toFixed(0) || "75"}% (GPIO 14)
            </div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Health Risk Index</div>
            <div className="mono" style={{ fontSize: "18px", fontWeight: 700, color: riskScore > 60 ? "#f43f5e" : riskScore > 30 ? "#f59e0b" : "#10b981", marginTop: 4 }}>
              {riskScore}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
              Classification: {predictedFault}
            </div>
          </div>
        </div>
      </div>

      {/* SCHEMATIC DIGITAL TWIN DIAGRAM */}
      <div className="industrial-card">
        <div className="card-header-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>Mechanical Drive Schematic & Sensor Node Placement</div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Physical layout of the DC motor, MPU6050 vibration sensor, thermistor, and roller
            </div>
          </div>
        </div>

        {/* Visual Schematic Diagram */}
        <div style={{ padding: "30px 10px", display: "flex", justifyContent: "center", alignItems: "center", overflowX: "auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: "750px" }}>
            
            {/* Unit 1: 12V DC Motor */}
            <div style={{ width: 150, padding: 16, background: "#0d1527", borderRadius: 10, border: `2px solid ${motorSub.color}`, textAlign: "center" }}>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Drive Unit</div>
              <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-main)", marginTop: 4 }}>12V DC Motor</div>
              <div style={{ marginTop: 10, padding: "4px 8px", background: motorSub.bg, color: motorSub.color, borderRadius: 6, fontSize: "11px", fontWeight: 700 }}>
                {motorSub.label}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 8 }}>
                NTC 10K: <strong style={{ color: motorSub.color }}>{sensor.temperature?.toFixed(1)}°C</strong>
              </div>
            </div>

            {/* Coupling */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ height: 16, width: 30, background: couplingSub.color, borderRadius: 4 }}></div>
              <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>Coupling</div>
            </div>

            {/* Unit 2: Drive End Bearing & MPU6050 */}
            <div style={{ width: 170, padding: 16, background: "#0d1527", borderRadius: 10, border: `2px solid ${bearingSub.color}`, textAlign: "center" }}>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Sensing Hub</div>
              <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-main)", marginTop: 4 }}>MPU6050 & Bearing</div>
              <div style={{ marginTop: 10, padding: "4px 8px", background: bearingSub.bg, color: bearingSub.color, borderRadius: 6, fontSize: "11px", fontWeight: 700 }}>
                {bearingSub.label}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: 8 }}>
                Vibration: <strong style={{ color: bearingSub.color }}>{sensor.vibration_magnitude?.toFixed(1)} m/s²</strong>
              </div>
            </div>

            {/* Shaft */}
            <div style={{ height: 12, width: 35, background: "#334155", borderRadius: 2 }}></div>

            {/* Unit 3: Paper Mill Roller Cylinder */}
            <div style={{ flex: 1, padding: 20, background: "#0d1527", borderRadius: 10, border: `2px solid ${rollerSub.color}`, textAlign: "center" }}>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Rotating Body</div>
              <div style={{ fontWeight: 700, fontSize: "15px", color: "var(--text-main)", marginTop: 4 }}>Continuous Roller Section</div>
              <div style={{ marginTop: 10, display: "inline-block", padding: "4px 10px", background: rollerSub.bg, color: rollerSub.color, borderRadius: 6, fontSize: "11px", fontWeight: 700 }}>
                {rollerSub.label}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)", marginTop: 8 }}>
                Simulating continuous calender roller press contact in paper production
              </div>
            </div>

            {/* Shaft */}
            <div style={{ height: 12, width: 35, background: "#334155", borderRadius: 2 }}></div>

            {/* Unit 4: Non-Drive End Pillow Block */}
            <div style={{ width: 140, padding: 16, background: "#0d1527", borderRadius: 10, border: "1px solid var(--border-dim)", textAlign: "center" }}>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Non-Drive End</div>
              <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-main)", marginTop: 4 }}>Pillow Bearing</div>
              <div style={{ marginTop: 10, padding: "4px 8px", background: "rgba(16, 185, 129, 0.15)", color: "#10b981", borderRadius: 6, fontSize: "11px", fontWeight: 700 }}>
                OPTIMAL
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 8 }}>Support housing</div>
            </div>

          </div>
        </div>
      </div>

      {/* SECTION 5: CONDITION MONITORING THRESHOLDS TABLE */}
      <div className="industrial-card">
        <div className="card-header-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>Condition Monitoring Calibration & Threshold Matrix</div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Configurable prototype engineering thresholds (ISO 10816 adapted for prototype scale)
            </div>
          </div>
        </div>

        <div className="table-container" style={{ marginTop: 12 }}>
          <table className="industrial-table">
            <thead>
              <tr>
                <th>Machine State</th>
                <th>Vibration Threshold (Magnitude)</th>
                <th>Temperature Threshold</th>
                <th>Current Observation</th>
                <th>Evaluation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong style={{ color: "#34d399" }}>NORMAL / HEALTHY</strong></td>
                <td>&lt; 12.0 m/s²</td>
                <td>&lt; 50.0 °C</td>
                <td className="mono">{sensor.vibration_magnitude?.toFixed(1)} m/s² | {sensor.temperature?.toFixed(1)}°C</td>
                <td>
                  {sensor.vibration_magnitude < 12 && sensor.temperature < 50 ? (
                    <span className="status-pill pill-healthy">Compliant</span>
                  ) : (
                    <span className="status-pill pill-info">Exceeded</span>
                  )}
                </td>
              </tr>
              <tr>
                <td><strong style={{ color: "#fbbf24" }}>WARNING BAND</strong></td>
                <td>12.0 – 15.0 m/s²</td>
                <td>50.0 – 55.0 °C</td>
                <td>Proactive inspection required</td>
                <td>
                  {(sensor.vibration_magnitude >= 12 && sensor.vibration_magnitude <= 15) || (sensor.temperature >= 50 && sensor.temperature <= 55) ? (
                    <span className="status-pill pill-warning">Triggered</span>
                  ) : (
                    <span style={{ color: "var(--text-dim)" }}>Inactive</span>
                  )}
                </td>
              </tr>
              <tr>
                <td><strong style={{ color: "#fb923c" }}>MECHANICAL FAULT</strong></td>
                <td>&gt; 15.0 m/s²</td>
                <td>Any</td>
                <td>Bearing fatigue, unbalance, misalignment</td>
                <td>
                  {sensor.vibration_magnitude > 15 ? (
                    <span className="status-pill pill-fault">Active Fault</span>
                  ) : (
                    <span style={{ color: "var(--text-dim)" }}>Clear</span>
                  )}
                </td>
              </tr>
              <tr>
                <td><strong style={{ color: "#fb7185" }}>THERMAL FAULT</strong></td>
                <td>Any</td>
                <td>&gt; 55.0 °C</td>
                <td>Motor coil overheating, friction, ventilation loss</td>
                <td>
                  {sensor.temperature > 55 ? (
                    <span className="status-pill pill-critical">Active Thermal Fault</span>
                  ) : (
                    <span style={{ color: "var(--text-dim)" }}>Clear</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
