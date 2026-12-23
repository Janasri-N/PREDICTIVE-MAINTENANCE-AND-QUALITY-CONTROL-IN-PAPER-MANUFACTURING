import React from "react";
import { Play, Square, Activity, Cpu, Radio, AlertTriangle } from "lucide-react";

export default function Header({
  simStatus,
  onStartSim,
  onStopSim,
  onSetMode,
  dataSource,
  isConnected
}) {
  const modes = [
    { id: "NORMAL", label: "Normal" },
    { id: "BEARING FAULT", label: "Bearing Fault" },
    { id: "UNBALANCE", label: "Unbalance" },
    { id: "MISALIGNMENT", label: "Misalignment" },
    { id: "OVERHEATING", label: "Overheating" },
    { id: "CRITICAL", label: "Critical" },
  ];

  const isSim = dataSource === "SIMULATION";

  return (
    <header className="topbar">
      <div className="topbar-title">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Activity size={22} color="#06b6d4" />
          <h1>Paper Mill Predictive Maintenance & Quality Control</h1>
        </div>
        <p style={{ marginTop: "2px" }}>
          AI-Powered Industrial IoT Machine Health Monitoring & Defect Classification
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
        {/* Hardware vs Simulation Data Source Badge */}
        <div
          className={`status-pill ${isSim ? "pill-warning" : "pill-healthy"}`}
          style={{ padding: "6px 14px", fontSize: "12px" }}
          title={isSim ? "Demonstration mode with synthetic telemetry" : "Direct hardware readings from ESP32 node"}
        >
          <span className={`glow-dot ${isSim ? "dot-yellow" : "dot-green"}`}></span>
          <strong>DATA SOURCE: {dataSource || "SIMULATION"}</strong>
        </div>

        {/* Real-Time Streaming Indicator */}
        <div className="status-pill pill-info" style={{ padding: "6px 12px" }}>
          <Radio size={14} className={isConnected ? "pulse" : ""} />
          <span>{isConnected ? "LIVE STREAM 1.5s" : "CONNECTING..."}</span>
        </div>

        {/* Simulation Controls Toolbar */}
        <div className="sim-toolbar">
          <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-dim)", textTransform: "uppercase" }}>
            Simulation:
          </span>

          {simStatus?.is_running ? (
            <button className="btn-control btn-danger" onClick={onStopSim} title="Halt sensor generator loop">
              <Square size={13} />
              Stop
            </button>
          ) : (
            <button className="btn-control btn-success" onClick={() => onStartSim("NORMAL")} title="Start sensor generator">
              <Play size={13} />
              Start
            </button>
          )}

          {modes.map((m) => {
            const isActive = simStatus?.is_running && simStatus?.mode === m.id;
            return (
              <button
                key={m.id}
                className={`btn-control ${isActive ? "active" : ""}`}
                onClick={() => onSetMode(m.id)}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
