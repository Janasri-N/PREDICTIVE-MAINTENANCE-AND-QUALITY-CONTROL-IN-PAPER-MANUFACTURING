import React, { useState, useEffect } from "react";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ClipboardList,
  PlusCircle,
  CheckSquare,
  Square
} from "lucide-react";
import {
  fetchAlerts,
  acknowledgeAlert,
  fetchMaintenanceLogs,
  addMaintenanceLog
} from "../services/api";

export default function MaintenancePage({ telemetry }) {
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [completedSteps, setCompletedSteps] = useState({});
  const [newLogAction, setNewLogAction] = useState("");
  const [newLogPriority, setNewLogPriority] = useState("MEDIUM");

  const loadData = async () => {
    const [resAlerts, resLogs] = await Promise.all([
      fetchAlerts(30),
      fetchMaintenanceLogs()
    ]);
    if (resAlerts) setAlerts(resAlerts);
    if (resLogs) setLogs(resLogs);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAcknowledge = async (alertId) => {
    await acknowledgeAlert(alertId);
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: "ACKNOWLEDGED" } : a))
    );
  };

  const handleToggleStep = (index) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const handleAddLog = async (e) => {
    e.preventDefault();
    if (!newLogAction.trim()) return;

    const payload = {
      fault_type: telemetry?.predicted_fault || "Scheduled Inspection",
      action: newLogAction,
      priority: newLogPriority,
      status: "OPEN"
    };

    const created = await addMaintenanceLog(payload);
    if (created) {
      setLogs([created, ...logs]);
      setNewLogAction("");
    }
  };

  const steps = telemetry?.maintenance_steps || [
    "Continue standard continuous operation.",
    "Perform routine visual inspection and scheduled sensory log.",
    "Maintain baseline automated trend monitoring."
  ];

  const possibleCauses = telemetry?.possible_causes || ["Normal steady-state continuous operation"];
  const priority = telemetry?.maintenance_priority || "LOW";

  const getPriorityBadge = (p) => {
    switch (p) {
      case "CRITICAL":
        return <span className="status-pill pill-critical">CRITICAL PRIORITY</span>;
      case "HIGH":
        return <span className="status-pill pill-fault">HIGH PRIORITY</span>;
      case "MEDIUM":
        return <span className="status-pill pill-warning">MEDIUM PRIORITY</span>;
      default:
        return <span className="status-pill pill-healthy">LOW / ROUTINE</span>;
    }
  };

  return (
    <div className="page-body">
      {/* SECTION 16: INTELLIGENT MAINTENANCE RECOMMENDATION CARD */}
      <div className="industrial-card" style={{ borderLeft: `5px solid ${priority === "CRITICAL" ? "#f43f5e" : priority === "HIGH" ? "#f97316" : priority === "MEDIUM" ? "#f59e0b" : "#10b981"}` }}>
        <div className="card-header-row">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ClipboardList size={22} color="#06b6d4" />
            <div>
              <div style={{ fontSize: "17px", fontWeight: 700, color: "var(--text-main)" }}>
                Intelligent Prescriptive Maintenance Action Plan
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                Automated prescriptive guidance derived from multi-sensor condition evaluation
              </div>
            </div>
          </div>
          <div>{getPriorityBadge(priority)}</div>
        </div>

        <div className="card-grid-2" style={{ marginTop: 16 }}>
          {/* Causes & Detection */}
          <div style={{ background: "#0d1527", padding: "16px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>Detected Condition</div>
            <div style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc", marginTop: 4 }}>
              {telemetry?.predicted_fault || "SYSTEM HEALTHY"}
            </div>

            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase", marginTop: 14 }}>
              Probable Root Causes:
            </div>
            <ul style={{ paddingLeft: 18, marginTop: 6, fontSize: "13px", color: "var(--text-muted)" }}>
              {possibleCauses.map((cause, idx) => (
                <li key={idx} style={{ marginBottom: 4 }}>{cause}</li>
              ))}
            </ul>
          </div>

          {/* Interactive Action Steps Checklist */}
          <div style={{ background: "#0d1527", padding: "16px", borderRadius: "8px", border: "1px solid var(--border-dim)" }}>
            <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>
              Standard Operating Procedure (SOP) Checklist
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
              {steps.map((step, idx) => {
                const isDone = !!completedSteps[idx];
                return (
                  <div
                    key={idx}
                    onClick={() => handleToggleStep(idx)}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "8px 10px",
                      borderRadius: 6,
                      background: isDone ? "rgba(16, 185, 129, 0.1)" : "var(--bg-elevated)",
                      border: isDone ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid transparent",
                      cursor: "pointer",
                      transition: "all 0.15s ease"
                    }}
                  >
                    {isDone ? <CheckSquare size={16} color="#10b981" /> : <Square size={16} color="#94a3b8" />}
                    <span
                      style={{
                        fontSize: "13px",
                        color: isDone ? "#34d399" : "var(--text-main)",
                        textDecoration: isDone ? "line-through" : "none"
                      }}
                    >
                      {idx + 1}. {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 17: REAL-TIME ALERTS TABLE */}
      <div className="industrial-card">
        <div className="card-header-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>Active Safety & Anomaly Alerts</div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Automated threshold violation alarms and risk trigger events
            </div>
          </div>
        </div>

        <div className="table-container" style={{ marginTop: 12 }}>
          <table className="industrial-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Severity</th>
                <th>Sensor</th>
                <th>Observed Value</th>
                <th>Threshold</th>
                <th>Alert Description</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: "center", color: "var(--text-dim)", padding: 24 }}>
                    No anomalous alarms recorded. All sensors operating within safe parameters.
                  </td>
                </tr>
              ) : (
                alerts.map((al) => (
                  <tr key={al.id}>
                    <td className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      {al.timestamp ? new Date(al.timestamp).toLocaleTimeString() : "-"}
                    </td>
                    <td>
                      <span className={`status-pill ${al.severity === "CRITICAL" ? "pill-critical" : al.severity === "HIGH" ? "pill-fault" : "pill-warning"}`}>
                        {al.severity}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>{al.sensor}</td>
                    <td className="mono">{al.value}</td>
                    <td className="mono" style={{ color: "var(--text-dim)" }}>{al.threshold}</td>
                    <td style={{ maxWidth: 300, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {al.message}
                    </td>
                    <td>
                      <span className={`status-pill ${al.status === "ACTIVE" ? "pill-critical" : "pill-healthy"}`} style={{ fontSize: "10px" }}>
                        {al.status}
                      </span>
                    </td>
                    <td>
                      {al.status === "ACTIVE" ? (
                        <button
                          className="btn-control"
                          style={{ padding: "3px 8px", fontSize: "11px" }}
                          onClick={() => handleAcknowledge(al.id)}
                        >
                          Acknowledge
                        </button>
                      ) : (
                        <span style={{ fontSize: "12px", color: "#10b981" }}>Acknowledged</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* LOG MAINTENANCE ACTION & HISTORY */}
      <div className="card-grid-2">
        {/* Create Log */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>Log Maintenance Action</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>Record technician intervention or parts replacement</div>
            </div>
          </div>
          <form onSubmit={handleAddLog} style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                Intervention Priority
              </label>
              <select
                className="search-input"
                value={newLogPriority}
                onChange={(e) => setNewLogPriority(e.target.value)}
                style={{ width: "100%" }}
              >
                <option value="LOW">LOW (Routine / Inspection)</option>
                <option value="MEDIUM">MEDIUM (Lubrication / Alignment)</option>
                <option value="HIGH">HIGH (Bearing / Motor Service)</option>
                <option value="CRITICAL">CRITICAL (Emergency Replacement)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginBottom: 4 }}>
                Maintenance Action Notes
              </label>
              <textarea
                className="search-input"
                rows="3"
                value={newLogAction}
                onChange={(e) => setNewLogAction(e.target.value)}
                placeholder="E.g., Replenished lithium grease on drive-end pillow block bearing and torqued mounting bolts to 18 Nm."
                style={{ width: "100%", resize: "vertical" }}
                required
              />
            </div>
            <button type="submit" className="btn-control btn-success" style={{ alignSelf: "flex-start", padding: "8px 16px" }}>
              <PlusCircle size={15} /> Save Maintenance Record
            </button>
          </form>
        </div>

        {/* Maintenance Log History */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>Maintenance History Log</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>Historical service interventions</div>
            </div>
          </div>
          <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
            {logs.map((lg) => (
              <div key={lg.id} style={{ background: "#0d1527", padding: "10px 14px", borderRadius: 6, border: "1px solid var(--border-dim)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-main)" }}>{lg.fault_type}</span>
                  <span className={`status-pill ${lg.priority === "CRITICAL" ? "pill-critical" : lg.priority === "HIGH" ? "pill-fault" : "pill-healthy"}`} style={{ fontSize: "10px" }}>
                    {lg.priority}
                  </span>
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 4 }}>
                  {lg.action}
                </div>
                <div style={{ fontSize: "10px", color: "var(--text-dim)", marginTop: 6 }}>
                  Logged: {lg.timestamp ? new Date(lg.timestamp).toLocaleString() : "Recent"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
