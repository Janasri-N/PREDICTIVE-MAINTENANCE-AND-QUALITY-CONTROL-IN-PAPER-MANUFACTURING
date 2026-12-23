import React from "react";
import {
  Activity,
  Thermometer,
  Gauge,
  ShieldCheck,
  AlertTriangle,
  RotateCw,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Info
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from "recharts";

export default function DashboardPage({ telemetry, history = [], onNavigateTab }) {
  const sensor = telemetry?.sensor_reading || {};
  const status = telemetry?.machine_status || "HEALTHY";
  const riskScore = telemetry?.risk_score ?? 18;
  const riskCategory = telemetry?.risk_category || "Low Risk";
  const predictedFault = telemetry?.predicted_fault || "SYSTEM HEALTHY";
  const confidence = telemetry?.confidence ? Math.round(telemetry.confidence * 100) : 88;
  const trends = telemetry?.trends || {};

  // Color mapping based on status
  const getStatusBadge = (st) => {
    switch (st) {
      case "HEALTHY":
        return <span className="status-pill pill-healthy"><span className="glow-dot dot-green"></span> SYSTEM HEALTHY</span>;
      case "WARNING":
        return <span className="status-pill pill-warning"><span className="glow-dot dot-yellow"></span> WARNING STATE</span>;
      case "MECHANICAL FAULT":
        return <span className="status-pill pill-fault"><span className="glow-dot dot-red"></span> MECHANICAL FAULT</span>;
      case "THERMAL FAULT":
        return <span className="status-pill pill-fault"><span className="glow-dot dot-red"></span> THERMAL FAULT</span>;
      case "CRITICAL":
        return <span className="status-pill pill-critical"><span className="glow-dot dot-red"></span> CRITICAL CONDITION</span>;
      default:
        return <span className="status-pill pill-info">{st}</span>;
    }
  };

  const renderTrendIcon = (t) => {
    if (t?.includes("INCREASING")) return <TrendingUp size={14} color="#f59e0b" />;
    if (t?.includes("DECREASING")) return <TrendingDown size={14} color="#10b981" />;
    return <Minus size={14} color="#94a3b8" />;
  };

  // Format chart time
  const formattedHistory = history.map((item, idx) => ({
    time: item.timestamp ? new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : `t-${history.length - idx}`,
    vibration: item.vibration_magnitude,
    temp: item.temperature,
    risk: item.risk_score || 20,
    speed: item.motor_speed || 60
  }));

  return (
    <div className="page-body">
      {/* Configurable Engineering Thresholds Notice */}
      <div className="disclaimer-banner">
        <Info size={16} color="#06b6d4" />
        <span>
          <strong>Engineering Condition Thresholds:</strong> Healthy Vibration &lt; 12.0 m/s², Temp &lt; 50°C | Warning Band: 12-15 m/s² or 50-55°C | Fault &gt; 15 m/s² or &gt; 55°C.
          <em> (Configurable prototype engineering thresholds, not universal paper-mill safety limits.)</em>
        </span>
      </div>

      {/* SECTION 12: 6 MAIN KPI CARDS */}
      <div className="card-grid-6">
        {/* CARD 1: Machine Status */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Machine Status</span>
            <Activity size={18} color="#06b6d4" />
          </div>
          <div style={{ margin: "8px 0" }}>{getStatusBadge(status)}</div>
          <div className="card-subtext">
            <span>Section: Continuous Roller Rig</span>
          </div>
        </div>

        {/* CARD 2: Current Vibration */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Vibration Magnitude</span>
            <Activity size={18} color={sensor.vibration_magnitude > 12 ? "#f59e0b" : "#10b981"} />
          </div>
          <div className="card-metric-val mono">
            {sensor.vibration_magnitude ? sensor.vibration_magnitude.toFixed(1) : "0.0"} <span style={{ fontSize: "14px", fontWeight: "normal", color: "var(--text-muted)" }}>m/s²</span>
          </div>
          <div className="card-subtext">
            {renderTrendIcon(trends.vibration_trend)}
            <span>Trend: {trends.vibration_trend || "STABLE"}</span>
          </div>
        </div>

        {/* CARD 3: Motor Temperature */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Motor Temperature</span>
            <Thermometer size={18} color={sensor.temperature > 50 ? "#f43f5e" : "#06b6d4"} />
          </div>
          <div className="card-metric-val mono">
            {sensor.temperature ? sensor.temperature.toFixed(1) : "0.0"} <span style={{ fontSize: "14px", fontWeight: "normal", color: "var(--text-muted)" }}>°C</span>
          </div>
          <div className="card-subtext">
            {renderTrendIcon(trends.temperature_trend)}
            <span>Trend: {trends.temperature_trend || "STABLE"}</span>
          </div>
        </div>

        {/* CARD 4: Machine Risk */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Machine Risk Index</span>
            <ShieldCheck size={18} color={riskScore > 60 ? "#f43f5e" : riskScore > 30 ? "#f59e0b" : "#10b981"} />
          </div>
          <div className="card-metric-val mono" style={{ color: riskScore > 60 ? "#fb7185" : riskScore > 30 ? "#fbbf24" : "#34d399" }}>
            {riskScore}%
          </div>
          <div className="card-subtext">
            <span style={{ fontWeight: 600 }}>{riskCategory}</span>
            <span>(0-100 Multi-factor)</span>
          </div>
        </div>

        {/* CARD 5: Predicted Condition */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">AI Diagnosis</span>
            <Sparkles size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: "15px", fontWeight: 700, color: "#c084fc", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {predictedFault}
          </div>
          <div className="card-subtext">
            <span>Confidence: {confidence}% (Random Forest)</span>
          </div>
        </div>

        {/* CARD 6: Motor Speed */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Motor Speed / PWM</span>
            <RotateCw size={18} color="#06b6d4" />
          </div>
          <div className="card-metric-val mono">
            {sensor.motor_speed ? sensor.motor_speed.toFixed(0) : "60"} <span style={{ fontSize: "14px", fontWeight: "normal", color: "var(--text-muted)" }}>RPM</span>
          </div>
          <div className="card-subtext">
            <span>Drive PWM: {sensor.pwm ? sensor.pwm.toFixed(0) : "75"}% duty</span>
          </div>
        </div>
      </div>

      {/* QUICK SUMMARY CHARTS ROW */}
      <div className="card-grid-2">
        {/* Real-time Vibration Magnitude chart */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: "14px" }}>Vibration Telemetry Stream</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>MPU6050 3-Axis calculated magnitude vs limits</div>
            </div>
            <button className="btn-control" onClick={() => onNavigateTab("live")}>Full View</button>
          </div>
          <div style={{ height: 220, marginTop: 10 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} domain={[0, 25]} unit=" m/s²" />
                <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
                <ReferenceLine y={12.0} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "Warning 12m/s²", fill: "#f59e0b", fontSize: 10 }} />
                <ReferenceLine y={15.0} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: "Fault 15m/s²", fill: "#f43f5e", fontSize: 10 }} />
                <Line type="monotone" dataKey="vibration" stroke="#06b6d4" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real-time Temperature & Risk chart */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: "14px" }}>Motor Thermal Profile & Risk Index</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>NTC 10K Thermistor & Dynamic Health Risk</div>
            </div>
            <button className="btn-control" onClick={() => onNavigateTab("predictions")}>AI Breakdown</button>
          </div>
          <div style={{ height: 220, marginTop: 10 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis yAxisId="left" stroke="#64748b" fontSize={10} domain={[25, 75]} unit=" °C" />
                <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={10} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
                <ReferenceLine yAxisId="left" y={50.0} stroke="#f59e0b" strokeDasharray="4 4" />
                <ReferenceLine yAxisId="left" y={55.0} stroke="#f43f5e" strokeDasharray="4 4" />
                <Line yAxisId="left" type="monotone" dataKey="temp" stroke="#f43f5e" strokeWidth={2} dot={false} isAnimationActive={false} name="Temperature" />
                <Line yAxisId="right" type="monotone" dataKey="risk" stroke="#8b5cf6" strokeWidth={2} dot={false} isAnimationActive={false} name="Risk Score" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* MAINTENANCE & ACTION SUMMARY BANNER */}
      <div className="industrial-card" style={{ borderLeft: `4px solid ${riskScore > 60 ? "#f43f5e" : riskScore > 30 ? "#f59e0b" : "#10b981"}` }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span className={`status-pill ${riskScore > 60 ? "pill-critical" : riskScore > 30 ? "pill-warning" : "pill-healthy"}`}>
                Priority: {telemetry?.maintenance_priority || "LOW"}
              </span>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Condition Diagnostic: <strong>{predictedFault}</strong>
              </span>
            </div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-main)", marginTop: 4 }}>
              Recommended Action: {telemetry?.recommendation || "Continue normal operation and routine monitoring."}
            </div>
            {telemetry?.maintenance_steps && telemetry.maintenance_steps.length > 0 && (
              <div style={{ marginTop: 8, fontSize: "13px", color: "var(--text-muted)" }}>
                First Step: 1. {telemetry.maintenance_steps[0]}
              </div>
            )}
          </div>
          <button className="btn-control" onClick={() => onNavigateTab("maintenance")} style={{ alignSelf: "center" }}>
            View Full Action Checklist
          </button>
        </div>
      </div>
    </div>
  );
}
