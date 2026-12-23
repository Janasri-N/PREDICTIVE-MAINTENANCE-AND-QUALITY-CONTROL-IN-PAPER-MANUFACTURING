import React, { useState, useEffect } from "react";
import {
  Table,
  Search,
  Filter,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import { fetchHistory } from "../services/api";

export default function SensorDataPage() {
  const [data, setData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortField, setSortField] = useState("id");
  const [sortAsc, setSortAsc] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const res = await fetchHistory(150);
    if (res) setData(res);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  // Filter
  const filtered = data.filter((item) => {
    const matchesSearch =
      (item.predicted_fault || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.machine_status || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.data_source || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || (item.machine_status || "HEALTHY") === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (valA === undefined) valA = 0;
    if (valB === undefined) valB = 0;

    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(sorted.length / pageSize) || 1;
  const paginated = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    if (data.length === 0) return;
    const headers = [
      "ID",
      "Timestamp",
      "Vibration_X",
      "Vibration_Y",
      "Vibration_Z",
      "Vibration_Magnitude",
      "Temperature",
      "Motor_Speed",
      "PWM",
      "Machine_Status",
      "Predicted_Fault",
      "Risk_Score",
      "Data_Source"
    ];

    const rows = data.map((d) => [
      d.id,
      d.timestamp,
      d.vibration_x,
      d.vibration_y,
      d.vibration_z,
      d.vibration_magnitude,
      d.temperature,
      d.motor_speed,
      d.pwm,
      d.machine_status || "HEALTHY",
      `"${d.predicted_fault || "SYSTEM HEALTHY"}"`,
      d.risk_score || 20,
      d.data_source
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `paper_mill_sensor_telemetry_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-body">
      {/* Top Header & Search Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
        <div>
          <h2 style={{ fontSize: "18px", fontWeight: 700 }}>Raw Telemetry & Defect Classification Database</h2>
          <p style={{ fontSize: "12px", color: "var(--text-dim)" }}>
            Inspect historical records stored in SQLite with real-time ML risk evaluations
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {/* Search Box */}
          <div style={{ position: "relative" }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search fault, status..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
            <Search size={15} color="#94a3b8" style={{ position: "absolute", left: 10, top: 11 }} />
          </div>

          {/* Filter Status */}
          <select
            className="search-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="HEALTHY">HEALTHY</option>
            <option value="WARNING">WARNING</option>
            <option value="MECHANICAL FAULT">MECHANICAL FAULT</option>
            <option value="THERMAL FAULT">THERMAL FAULT</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>

          {/* CSV Export Button */}
          <button className="btn-control" onClick={handleExportCSV} title="Download CSV">
            <Download size={14} /> Export CSV
          </button>

          <button className="btn-control" onClick={loadData} title="Refresh Table">
            <RefreshCw size={14} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>

      {/* SENSOR DATA TABLE */}
      <div className="industrial-card" style={{ padding: 0 }}>
        <div className="table-container">
          <table className="industrial-table">
            <thead>
              <tr>
                <th onClick={() => handleSort("id")} style={{ cursor: "pointer" }}>
                  ID <ArrowUpDown size={11} style={{ display: "inline" }} />
                </th>
                <th onClick={() => handleSort("timestamp")} style={{ cursor: "pointer" }}>
                  Timestamp <ArrowUpDown size={11} style={{ display: "inline" }} />
                </th>
                <th>X (m/s²)</th>
                <th>Y (m/s²)</th>
                <th>Z (m/s²)</th>
                <th onClick={() => handleSort("vibration_magnitude")} style={{ cursor: "pointer" }}>
                  Overall Vib <ArrowUpDown size={11} style={{ display: "inline" }} />
                </th>
                <th onClick={() => handleSort("temperature")} style={{ cursor: "pointer" }}>
                  Temp (°C) <ArrowUpDown size={11} style={{ display: "inline" }} />
                </th>
                <th>RPM</th>
                <th>PWM %</th>
                <th>Status</th>
                <th>Predicted Defect</th>
                <th onClick={() => handleSort("risk_score")} style={{ cursor: "pointer" }}>
                  Risk % <ArrowUpDown size={11} style={{ display: "inline" }} />
                </th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan="13" style={{ textAlign: "center", padding: 28, color: "var(--text-dim)" }}>
                    No sensor records matching query.
                  </td>
                </tr>
              ) : (
                paginated.map((row) => (
                  <tr key={row.id}>
                    <td className="mono" style={{ color: "var(--text-dim)" }}>#{row.id}</td>
                    <td className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      {row.timestamp ? new Date(row.timestamp).toLocaleTimeString() : "-"}
                    </td>
                    <td className="mono">{row.vibration_x?.toFixed(2)}</td>
                    <td className="mono">{row.vibration_y?.toFixed(2)}</td>
                    <td className="mono">{row.vibration_z?.toFixed(2)}</td>
                    <td className="mono" style={{ fontWeight: 700, color: row.vibration_magnitude > 12 ? "#f59e0b" : "#38bdf8" }}>
                      {row.vibration_magnitude?.toFixed(2)}
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: row.temperature > 50 ? "#f43f5e" : "#f8fafc" }}>
                      {row.temperature?.toFixed(1)}
                    </td>
                    <td className="mono">{row.motor_speed?.toFixed(0)}</td>
                    <td className="mono">{row.pwm?.toFixed(0)}%</td>
                    <td>
                      <span className={`status-pill ${row.machine_status === "HEALTHY" ? "pill-healthy" : row.machine_status === "WARNING" ? "pill-warning" : "pill-critical"}`} style={{ fontSize: "10px" }}>
                        {row.machine_status || "HEALTHY"}
                      </span>
                    </td>
                    <td style={{ fontSize: "12px", fontWeight: 600 }}>
                      {row.predicted_fault || "SYSTEM HEALTHY"}
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: (row.risk_score || 20) > 60 ? "#f43f5e" : (row.risk_score || 20) > 30 ? "#f59e0b" : "#34d399" }}>
                      {row.risk_score ?? 20}%
                    </td>
                    <td>
                      <span className="status-pill pill-info" style={{ fontSize: "9px" }}>
                        {row.data_source || "SIM"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderTop: "1px solid var(--border-dim)" }}>
          <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
            Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, sorted.length)} of {sorted.length} entries
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              className="btn-control"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", padding: "0 6px" }}>
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="btn-control"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
