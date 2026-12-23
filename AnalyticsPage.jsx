import React, { useState, useEffect } from "react";
import {
  BarChart3,
  Calendar,
  AlertTriangle,
  Flame,
  Activity,
  CheckCircle,
  Clock,
  PieChart as PieIcon,
  RefreshCw
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart as RechartsBar,
  Bar,
  Cell
} from "recharts";
import { fetchAnalytics, fetchHistory } from "../services/api";

export default function AnalyticsPage() {
  const [range, setRange] = useState("24h");
  const [analytics, setAnalytics] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = async (r) => {
    setLoading(true);
    const [resAnalytics, resHistory] = await Promise.all([
      fetchAnalytics(r),
      fetchHistory(60)
    ]);
    if (resAnalytics) setAnalytics(resAnalytics);
    if (resHistory) setHistory(resHistory);
    setLoading(false);
  };

  useEffect(() => {
    loadData(range);
  }, [range]);

  const ranges = [
    { id: "1h", label: "Last 1 Hour" },
    { id: "6h", label: "Last 6 Hours" },
    { id: "24h", label: "Last 24 Hours" },
    { id: "7d", label: "Last 7 Days" },
  ];

  const formattedChart = history.map((h, i) => ({
    time: h.timestamp ? new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : `t-${i}`,
    vibration: h.vibration_magnitude,
    temperature: h.temperature
  }));

  // Fault distribution array
  const faultDist = analytics?.fault_distribution
    ? Object.entries(analytics.fault_distribution).map(([k, v]) => ({
        name: k.replace(" RISK", "").replace(" WARNING", "").replace("SYSTEM ", ""),
        count: v
      }))
    : [{ name: "Healthy", count: 1 }];

  return (
    <div className="page-body">
      {/* Top Controls & Time Range Selector */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
        <div>
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Historical Analytics & Uptime Analysis</h2>
          <p style={{ fontSize: "12px", color: "var(--text-dim)" }}>
            Aggregated sensor telemetry and anomaly incidence rates across selected timeframe
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {ranges.map((r) => (
            <button
              key={r.id}
              className={`btn-control ${range === r.id ? "active" : ""}`}
              onClick={() => setRange(r.id)}
            >
              <Calendar size={13} />
              {r.label}
            </button>
          ))}
          <button className="btn-control" onClick={() => loadData(range)} title="Refresh analytics data">
            <RefreshCw size={13} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>

      {/* METRIC CARDS ROW */}
      <div className="card-grid-4">
        {/* Avg & Max Vibration */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Vibration Magnitude</span>
            <Activity size={18} color="#06b6d4" />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Average</div>
              <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "var(--text-main)" }}>
                {analytics?.avg_vibration ?? "8.5"} <span style={{ fontSize: "12px", color: "var(--text-dim)" }}>m/s²</span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Peak Maximum</div>
              <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "#f59e0b" }}>
                {analytics?.max_vibration ?? "11.2"} <span style={{ fontSize: "12px", color: "var(--text-dim)" }}>m/s²</span>
              </div>
            </div>
          </div>
          <div className="card-subtext">
            <span>Threshold limit: 15.0 m/s²</span>
          </div>
        </div>

        {/* Avg & Max Temperature */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Motor Temperature</span>
            <Flame size={18} color="#f43f5e" />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Average</div>
              <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "var(--text-main)" }}>
                {analytics?.avg_temperature ?? "43.1"} <span style={{ fontSize: "12px", color: "var(--text-dim)" }}>°C</span>
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Peak Maximum</div>
              <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "#f43f5e" }}>
                {analytics?.max_temperature ?? "48.0"} <span style={{ fontSize: "12px", color: "var(--text-dim)" }}>°C</span>
              </div>
            </div>
          </div>
          <div className="card-subtext">
            <span>Critical limit: 55.0 °C</span>
          </div>
        </div>

        {/* Warning & Critical Events */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Anomalies Detected</span>
            <AlertTriangle size={18} color="#f59e0b" />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Warnings</div>
              <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "#fbbf24" }}>
                {analytics?.warnings_count ?? "0"}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Critical Events</div>
              <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "#fb7185" }}>
                {analytics?.critical_count ?? "0"}
              </div>
            </div>
          </div>
          <div className="card-subtext">
            <span>Automated alert triggers</span>
          </div>
        </div>

        {/* Uptime & Top Fault */}
        <div className="industrial-card">
          <div className="card-header-row">
            <span className="card-label">Uptime & Dominant State</span>
            <Clock size={18} color="#10b981" />
          </div>
          <div>
            <div className="mono" style={{ fontSize: "22px", fontWeight: 700, color: "#34d399" }}>
              {analytics?.uptime_percentage ?? "99.4"}%
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: 4 }}>
              Top State: <strong>{analytics?.most_frequent_fault || "SYSTEM HEALTHY"}</strong>
            </div>
          </div>
          <div className="card-subtext">
            <span>Sample count: {analytics?.sample_count ?? 0} ticks</span>
          </div>
        </div>
      </div>

      {/* CHARTS ROW */}
      <div className="card-grid-2">
        {/* Historical Trends */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>Historical Trend Patterns</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>Continuous vibration & temperature degradation tracking</div>
            </div>
          </div>
          <div style={{ height: 260, marginTop: 12 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis yAxisId="vib" stroke="#64748b" fontSize={10} domain={[0, 22]} unit=" m/s²" />
                <YAxis yAxisId="temp" orientation="right" stroke="#64748b" fontSize={10} domain={[30, 75]} unit=" °C" />
                <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
                <Line yAxisId="vib" type="monotone" dataKey="vibration" stroke="#06b6d4" strokeWidth={2} dot={false} name="Vibration (m/s²)" />
                <Line yAxisId="temp" type="monotone" dataKey="temperature" stroke="#f43f5e" strokeWidth={2} dot={false} name="Temperature (°C)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* State / Fault Distribution */}
        <div className="industrial-card">
          <div className="card-header-row">
            <div>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>Condition Distribution Occurrences</div>
              <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>Incidence frequency by classification tag</div>
            </div>
          </div>
          <div style={{ height: 260, marginTop: 12 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBar data={faultDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={{ backgroundColor: "#131c2e", borderColor: "#334155", fontSize: "12px" }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                  {faultDist.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={index % 2 === 0 ? "#06b6d4" : "#8b5cf6"} />
                  ))}
                </Bar>
              </RechartsBar>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
