import React from "react";
import {
  Activity,
  Thermometer,
  RotateCw,
  ShieldCheck,
  Compass,
  Sliders
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea
} from "recharts";

export default function LiveMonitoringPage({ telemetry, history = [] }) {
  const sensor = telemetry?.sensor_reading || {};

  const chartData = history.map((item, idx) => ({
    time: item.timestamp
      ? new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : `t-${history.length - idx}`,
    vibX: item.vibration_x,
    vibY: item.vibration_y,
    vibZ: item.vibration_z,
    vibMag: item.vibration_magnitude,
    temp: item.temperature,
    risk: item.risk_score || 20,
    speed: item.motor_speed || 60,
    pwm: item.pwm || 75
  }));

  return (
    <div className="page-body">
      {/* Real-time telemetry summary cards */}
      <div className="card-grid-4">
        {/* Tri-Axial Breakdown */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">MPU6050 3-Axis Telemetry</span>
            <Compass size={18} color="#06b6d4" />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>X (Radial)</div>
              <div className="mono" style={{ fontSize: "18px", fontWeight: 700, color: "#38bdf8" }}>
                {sensor.vibration_x?.toFixed(2) ?? "0.00"}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Y (Radial)</div>
              <div className="mono" style={{ fontSize: "18px", fontWeight: 700, color: "#818cf8" }}>
                {sensor.vibration_y?.toFixed(2) ?? "0.00"}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Z (Axial)</div>
              <div className="mono" style={{ fontSize: "18px", fontWeight: 700, color: "#c084fc" }}>
                {sensor.vibration_z?.toFixed(2) ?? "0.00"}
              </div>
            </div>
          </div>
          <div className="card-subtext" style={{ marginTop: 12 }}>
            <span>Vector Magnitude: <strong>{sensor.vibration_magnitude?.toFixed(2) ?? "0.00"} m/s²</strong></span>
          </div>
        </div>

        {/* NTC 10K Thermal */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Thermal Section (NTC 10K)</span>
            <Thermometer size={18} color="#f43f5e" />
          </div>
          <div className="card-metric-val mono" style={{ color: sensor.temperature > 50 ? "#f43f5e" : "#f8fafc" }}>
            {sensor.temperature?.toFixed(1) ?? "0.0"} <span style={{ fontSize: "16px", color: "var(--text-muted)" }}>°C</span>
          </div>
          <div className="card-subtext">
            <span>ADC Input: GPIO 36 (VP) Steinhart-Hart curve</span>
          </div>
        </div>

        {/* L298N Drive Speed */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">DC Gear Motor Drive</span>
            <RotateCw size={18} color="#06b6d4" />
          </div>
          <div className="card-metric-val mono">
            {sensor.motor_speed?.toFixed(1) ?? "60.0"} <span style={{ fontSize: "16px", color: "var(--text-muted)" }}>RPM</span>
          </div>
          <div className="card-subtext">
            <span>Rated: 12V 60RPM Gear Motor (1:50 Ratio)</span>
          </div>
        </div>

        {/* ENA PWM Duty */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Motor PWM Controller</span>
            <Sliders size={18} color="#10b981" />
          </div>
          <div className="card-metric-val mono">
            {sensor.pwm?.toFixed(0) ?? "75"} <span style={{ fontSize: "16px", color: "var(--text-muted)" }}>%</span>
          </div>
          <div className="card-subtext">
            <span>GPIO 14 (ENA) 8-Bit Hardware PWM</span>
          </div>
        </div>
      </div>

      {/* GRAPH 1: Vibration vs Time (X, Y, Z, and Overall) */}
      <div className="industrial-card">
        <div className="card-header-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>Graph 1: Vibration Signals vs Time (Tri-Axial & Overall Magnitude)</div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Formula: Magnitude = √(X² + Y² + Z²) | Engineering Thresholds: Warning @ 12.0 m/s², Fault @ 15.0 m/s²
            </div>
          </div>
        </div>
        <div style={{ height: 280, marginTop: 12 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} domain={[0, 24]} unit=" m/s²" />
              <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
              <ReferenceLine y={12.0} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "Warning (12 m/s²)", fill: "#f59e0b", fontSize: 10 }} />
              <ReferenceLine y={15.0} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: "Fault Limit (15 m/s²)", fill: "#f43f5e", fontSize: 10 }} />
              <Line type="monotone" dataKey="vibX" stroke="#38bdf8" strokeWidth={1.5} dot={false} isAnimationActive={false} name="X-Axis (Radial)" />
              <Line type="monotone" dataKey="vibY" stroke="#818cf8" strokeWidth={1.5} dot={false} isAnimationActive={false} name="Y-Axis (Radial)" />
              <Line type="monotone" dataKey="vibZ" stroke="#c084fc" strokeWidth={1.5} dot={false} isAnimationActive={false} name="Z-Axis (Axial)" />
              <Line type="monotone" dataKey="vibMag" stroke="#10b981" strokeWidth={2.5} dot={false} isAnimationActive={false} name="Overall Magnitude" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* GRAPH 2 & GRAPH 3 ROW */}
      <div className="card-grid-2">
        {/* GRAPH 2: Temperature vs Time */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>Graph 2: Motor Temperature vs Time</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                Thermal threshold monitoring: Warning @ 50.0°C | Fault @ 55.0°C
              </div>
            </div>
          </div>
          <div style={{ height: 260, marginTop: 12 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} domain={[25, 75]} unit=" °C" />
                <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
                <ReferenceLine y={50.0} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: "Warn 50°C", fill: "#f59e0b", fontSize: 10 }} />
                <ReferenceLine y={55.0} stroke="#f43f5e" strokeDasharray="4 4" label={{ value: "Fault 55°C", fill: "#f43f5e", fontSize: 10 }} />
                <Line type="monotone" dataKey="temp" stroke="#f43f5e" strokeWidth={2.5} dot={false} isAnimationActive={false} name="Temperature (°C)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* GRAPH 3: Risk Score vs Time */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>Graph 3: Health Risk Index vs Time (0–100)</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
                Multi-Factor Algorithmic Index with Safety Bands
              </div>
            </div>
          </div>
          <div style={{ height: 260, marginTop: 12 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
                <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
                <ReferenceArea y1={0} y2={30} fill="#10b981" fillOpacity={0.06} />
                <ReferenceArea y1={31} y2={60} fill="#f59e0b" fillOpacity={0.06} />
                <ReferenceArea y1={61} y2={80} fill="#f97316" fillOpacity={0.08} />
                <ReferenceArea y1={81} y2={100} fill="#f43f5e" fillOpacity={0.12} />
                <Line type="monotone" dataKey="risk" stroke="#8b5cf6" strokeWidth={2.5} dot={false} isAnimationActive={false} name="Risk Score (%)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* GRAPH 4: Motor Speed & PWM vs Time */}
      <div className="industrial-card">
        <div className="card-header-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>Graph 4: Motor Speed & PWM Duty vs Time</div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Drive dynamics under continuous mechanical load
            </div>
          </div>
        </div>
        <div style={{ height: 220, marginTop: 12 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis yAxisId="speed" stroke="#64748b" fontSize={11} domain={[40, 75]} unit=" RPM" />
              <YAxis yAxisId="pwm" orientation="right" stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
              <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Line yAxisId="speed" type="monotone" dataKey="speed" stroke="#06b6d4" strokeWidth={2} dot={false} isAnimationActive={false} name="Motor RPM" />
              <Line yAxisId="pwm" type="monotone" dataKey="pwm" stroke="#eab308" strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} name="PWM %" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
