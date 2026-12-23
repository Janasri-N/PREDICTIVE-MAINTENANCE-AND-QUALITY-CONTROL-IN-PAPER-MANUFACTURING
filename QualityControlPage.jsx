import React, { useState } from "react";
import {
  Layers,
  Clock,
  Droplets,
  Gauge,
  Thermometer,
  Wind,
  ShieldAlert,
  Info,
  CheckCircle2,
  Workflow
} from "lucide-react";

export default function QualityControlPage({ telemetry }) {
  const sensor = telemetry?.sensor_reading || {};
  const status = telemetry?.machine_status || "HEALTHY";

  // Simulated paper quality parameters
  const [dryerTemp, setDryerTemp] = useState(115.0); // °C
  const [paperMoisture, setPaperMoisture] = useState(6.2); // %
  const [ambientHumidity, setAmbientHumidity] = useState(48.0); // %
  const [webTension, setWebTension] = useState(240); // N
  const [rollerPressure, setRollerPressure] = useState(4.2); // bar
  const [steamPressure, setSteamPressure] = useState(3.5); // bar

  // Calculate paper quality risk derived from roller vibration + moisture
  const vibImpact = (sensor.vibration_magnitude || 8.0) > 12.0 ? 35 : 10;
  const moistureImpact = (paperMoisture < 4.5 || paperMoisture > 7.5) ? 30 : 5;
  const paperDefectRisk = Math.min(100, vibImpact + moistureImpact + (sensor.temperature > 50 ? 20 : 5));

  return (
    <div className="page-body">
      {/* SECTION 24: QUALITY CONTROL ARCHITECTURE EXTENSION */}
      <div className="industrial-card" style={{ background: "linear-gradient(135deg, #131c2e 0%, #1e293b 100%)" }}>
        <div className="card-header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Layers size={22} color="#06b6d4" />
            <div>
              <div style={{ fontSize: "17px", fontWeight: 700 }}>
                Paper Manufacturing Quality Control Extension
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                Integration of roller vibration & motor thermal signatures with downstream paper web quality parameters
              </div>
            </div>
          </div>
          <span className="status-pill pill-info">Architecture Extension</span>
        </div>

        <div style={{ marginTop: 14, fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.6 }}>
          In modern paper manufacturing, roller unbalance, bearing chatter, and thermal warping directly degrade paper formation, causing caliper variation, calender bar marks, and catastrophic web breaks. This modular extension links mechanical roller health with process quality telemetry.
        </div>

        {/* Paper Quality Sensor Inputs */}
        <div className="card-grid-6" style={{ marginTop: 20 }}>
          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Paper Moisture</span>
              <Droplets size={16} color="#38bdf8" />
            </div>
            <div className="mono" style={{ fontSize: "20px", fontWeight: 700, color: "#38bdf8", marginTop: 4 }}>
              {paperMoisture.toFixed(1)}%
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 2 }}>Target: 5.5% – 7.0%</div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Dryer Section Temp</span>
              <Thermometer size={16} color="#f97316" />
            </div>
            <div className="mono" style={{ fontSize: "20px", fontWeight: 700, color: "#f97316", marginTop: 4 }}>
              {dryerTemp.toFixed(1)}°C
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 2 }}>Target: 110°C – 120°C</div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Web Sheet Tension</span>
              <Gauge size={16} color="#a855f7" />
            </div>
            <div className="mono" style={{ fontSize: "20px", fontWeight: 700, color: "#c084fc", marginTop: 4 }}>
              {webTension} N
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 2 }}>Target: 220 – 260 N</div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Roller Nip Pressure</span>
              <Gauge size={16} color="#10b981" />
            </div>
            <div className="mono" style={{ fontSize: "20px", fontWeight: 700, color: "#34d399", marginTop: 4 }}>
              {rollerPressure.toFixed(1)} bar
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 2 }}>Target: 4.0 – 4.5 bar</div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Steam Pressure</span>
              <Wind size={16} color="#06b6d4" />
            </div>
            <div className="mono" style={{ fontSize: "20px", fontWeight: 700, color: "#06b6d4", marginTop: 4 }}>
              {steamPressure.toFixed(1)} bar
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 2 }}>Target: 3.2 – 3.8 bar</div>
          </div>

          <div style={{ background: "#0d1527", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Ambient Humidity</span>
              <Droplets size={16} color="#94a3b8" />
            </div>
            <div className="mono" style={{ fontSize: "20px", fontWeight: 700, color: "#f8fafc", marginTop: 4 }}>
              {ambientHumidity.toFixed(0)}%
            </div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 2 }}>Hood Exhaust Area</div>
          </div>
        </div>

        {/* Paper Quality Risk Correlation Bar */}
        <div style={{ marginTop: 20, padding: "14px 18px", background: "#0d1527", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-main)" }}>
              Quality Defect Correlation Score: <span className="mono" style={{ color: paperDefectRisk > 50 ? "#f43f5e" : "#10b981" }}>{paperDefectRisk}%</span>
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 2 }}>
              {sensor.vibration_magnitude > 12
                ? "Elevated roller vibration is introducing micro-thickness variations on the paper sheet surface."
                : "Roller rotation is smooth; paper caliper and surface gloss remain uniform."}
            </div>
          </div>
          <span className={`status-pill ${paperDefectRisk > 50 ? "pill-warning" : "pill-healthy"}`}>
            {paperDefectRisk > 50 ? "Quality Risk: Elevated" : "Quality Status: Grade A"}
          </span>
        </div>
      </div>

      {/* SECTION 30: REMAINING USEFUL LIFE (RUL) ARCHITECTURE PLACEHOLDER */}
      <div className="industrial-card" style={{ borderLeft: "5px solid #8b5cf6" }}>
        <div className="card-header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Clock size={22} color="#8b5cf6" />
            <div>
              <div style={{ fontSize: "17px", fontWeight: 700 }}>
                Remaining Useful Life (RUL) Prognostics Module
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                Run-to-failure degradation modeling pipeline
              </div>
            </div>
          </div>
          <span className="status-pill" style={{ background: "rgba(139, 92, 246, 0.15)", color: "#c084fc", border: "1px solid rgba(139, 92, 246, 0.3)" }}>
            R&D Pipeline Architecture
          </span>
        </div>

        {/* Required Placeholder Box */}
        <div style={{ margin: "16px 0", padding: "18px 20px", background: "rgba(139, 92, 246, 0.08)", borderRadius: 8, border: "1px dashed rgba(139, 92, 246, 0.4)" }}>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#d8b4fe", marginBottom: 6 }}>
            RUL Prediction: Requires sufficient historical degradation data
          </div>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.6 }}>
            In accordance with engineering integrity principles, Remaining Useful Life (RUL) cannot be accurately estimated using random numbers or arbitrary counters. RUL prognostics requires continuous, long-term <strong>run-to-failure machine degradation datasets</strong> from bearing run-in to catastrophic spalling.
          </p>
        </div>

        {/* Architectural Walkthrough Diagram */}
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-main)", marginBottom: 12 }}>
            Proposed Industry 4.0 RUL Implementation Methodology:
          </div>

          <div className="card-grid-4">
            <div style={{ background: "#0d1527", padding: "14px", borderRadius: 8, border: "1px solid var(--border-dim)" }}>
              <div style={{ fontSize: "11px", color: "#a855f7", fontWeight: 700 }}>STEP 1: ACCUMULATION</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#f8fafc", marginTop: 4 }}>Accelerated Life Testing</div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 4 }}>
                Run the 12V gear motor under simulated high radial load to record complete vibration drift from 8 m/s² up to mechanical seizure.
              </div>
            </div>

            <div style={{ background: "#0d1527", padding: "14px", borderRadius: 8, border: "1px solid var(--border-dim)" }}>
              <div style={{ fontSize: "11px", color: "#a855f7", fontWeight: 700 }}>STEP 2: HEALTH INDEX</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#f8fafc", marginTop: 4 }}>HI Feature Fusion</div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 4 }}>
                Fuse RMS vibration magnitude, peak kurtosis, and thermal gradient into a monotonic Health Index normalized from 1.0 (new) to 0.0 (failure).
              </div>
            </div>

            <div style={{ background: "#0d1527", padding: "14px", borderRadius: 8, border: "1px solid var(--border-dim)" }}>
              <div style={{ fontSize: "11px", color: "#a855f7", fontWeight: 700 }}>STEP 3: DEGRADATION REGRESSION</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#f8fafc", marginTop: 4 }}>Weibull / LSTM Pipeline</div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 4 }}>
                Train a recurrent LSTM or Weibull hazard survival model to predict the first time of threshold crossing (FTC).
              </div>
            </div>

            <div style={{ background: "#0d1527", padding: "14px", borderRadius: 8, border: "1px solid var(--border-dim)" }}>
              <div style={{ fontSize: "11px", color: "#a855f7", fontWeight: 700 }}>STEP 4: RUL HOURS OUTPUT</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#f8fafc", marginTop: 4 }}>Probabilistic Horizon</div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: 4 }}>
                Output estimated remaining operating hours with 95% confidence intervals for just-in-time bearing inventory ordering.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
