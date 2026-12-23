import React from "react";
import {
  LayoutDashboard,
  LineChart,
  Cpu,
  BrainCircuit,
  BarChart3,
  Wrench,
  Table,
  Layers,
  ShieldCheck,
  CheckCircle2,
  Database
} from "lucide-react";

export default function Sidebar({ activeTab, onSelectTab, activeAlertCount = 0 }) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "live", label: "Live Monitoring", icon: LineChart },
    { id: "health", label: "Machine Health", icon: Cpu },
    { id: "predictions", label: "AI Predictions", icon: BrainCircuit },
    { id: "analytics", label: "Historical Analytics", icon: BarChart3 },
    { id: "maintenance", label: "Maintenance", icon: Wrench, badge: activeAlertCount > 0 ? activeAlertCount : null },
    { id: "data", label: "Sensor Data Table", icon: Table },
    { id: "quality", label: "Quality Control & RUL", icon: Layers },
    { id: "datasets", label: "Datasets & Training", icon: Database },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "rgba(6, 182, 212, 0.2)", display: "flex", alignItems: "center", justifyContent: "center", color: "#06b6d4" }}>
            <Cpu size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "14px", letterSpacing: "-0.01em" }}>PaperMill 4.0</div>
            <div style={{ fontSize: "11px", color: "var(--text-dim)" }}>Predictive Maintenance</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <div
              key={item.id}
              className={`nav-item ${isActive ? "active" : ""}`}
              onClick={() => onSelectTab(item.id)}
            >
              <Icon size={18} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.badge && (
                <span
                  style={{
                    background: "rgba(244, 63, 94, 0.2)",
                    color: "#f43f5e",
                    padding: "2px 7px",
                    borderRadius: "9999px",
                    fontSize: "11px",
                    fontWeight: "700",
                    border: "1px solid rgba(244, 63, 94, 0.4)"
                  }}
                >
                  {item.badge}
                </span>
              )}
            </div>
          );
        })}
      </nav>

      {/* System Hardware Spec Footer */}
      <div style={{ padding: "16px", borderTop: "1px solid var(--border-dim)", fontSize: "11px", color: "var(--text-dim)" }}>
        <div style={{ fontWeight: 600, color: "var(--text-muted)", marginBottom: 4 }}>Prototype Hardware</div>
        <div>ESP32 Microcontroller</div>
        <div>MPU6050 Accelerometer (3-Axis)</div>
        <div>NTC 10K Thermistor (ADC VP)</div>
        <div>12V 60RPM DC Motor & L298N</div>
      </div>
    </aside>
  );
}
