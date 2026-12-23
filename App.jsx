import React, { useState, useEffect } from "react";
import Portal from "./components/Portal";
import DatasetsPage from "./pages/DatasetsPage";
import { authMe } from "./services/api";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import DashboardPage from "./pages/DashboardPage";
import LiveMonitoringPage from "./pages/LiveMonitoringPage";
import MachineHealthPage from "./pages/MachineHealthPage";
import PredictionsPage from "./pages/PredictionsPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import MaintenancePage from "./pages/MaintenancePage";
import SensorDataPage from "./pages/SensorDataPage";
import QualityControlPage from "./pages/QualityControlPage";
import {
  fetchLatestTelemetry,
  fetchHistory,
  fetchSimulationStatus,
  startSimulation,
  stopSimulation,
  setSimulationMode,
  fetchAlerts
} from "./services/api";

function DashboardApp({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [telemetry, setTelemetry] = useState(null);
  const [history, setHistory] = useState([]);
  const [simStatus, setSimStatus] = useState({ is_running: true, mode: "NORMAL", data_source: "SIMULATION" });
  const [isConnected, setIsConnected] = useState(false);
  const [activeAlertCount, setActiveAlertCount] = useState(0);

  // Polling loop for live telemetry updates every 1.5 seconds
  useEffect(() => {
    let isMounted = true;

    const pullData = async () => {
      try {
        const [resTelemetry, resHistory, resSim, resAlerts] = await Promise.all([
          fetchLatestTelemetry(),
          fetchHistory(50),
          fetchSimulationStatus(),
          fetchAlerts(20)
        ]);

        if (!isMounted) return;

        if (resTelemetry) {
          setTelemetry(resTelemetry);
          setIsConnected(true);
        } else {
          setIsConnected(false);
        }

        if (resHistory && resHistory.length > 0) {
          setHistory(resHistory);
        }

        if (resSim) {
          setSimStatus(resSim);
        }

        if (resAlerts) {
          const active = resAlerts.filter((a) => a.status === "ACTIVE").length;
          setActiveAlertCount(active);
        }
      } catch (err) {
        console.error("Data polling error:", err);
        if (isMounted) setIsConnected(false);
      }
    };

    // Initial pull
    pullData();

    // Stream interval: every 1.5 seconds
    const interval = setInterval(pullData, 1500);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Handlers for simulation buttons
  const handleStartSim = async (mode = "NORMAL") => {
    const res = await startSimulation(mode);
    if (res?.details) setSimStatus(res.details);
  };

  const handleStopSim = async () => {
    const res = await stopSimulation();
    if (res?.details) setSimStatus(res.details);
  };

  const handleSetMode = async (mode) => {
    const res = await setSimulationMode(mode);
    if (res?.details) setSimStatus(res.details);
  };

  const currentDataSource = telemetry?.data_source || simStatus?.data_source || "SIMULATION";

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeAlertCount={activeAlertCount}
      />

      {/* Main Content Area */}
      <div className="main-content">
        <div className="session-strip"><span>Signed in as <strong>{user?.name}</strong> · <b>{user?.role === "admin" ? "ADMINISTRATOR" : "USER"}</b></span><button onClick={onLogout}>Sign out</button></div>
        {/* Top Header with Data Source Badge & Simulation Toolbar */}
        <Header
          simStatus={simStatus}
          onStartSim={handleStartSim}
          onStopSim={handleStopSim}
          onSetMode={handleSetMode}
          dataSource={currentDataSource}
          isConnected={isConnected}
        />

        {/* View Router */}
        {activeTab === "dashboard" && (
          <DashboardPage
            telemetry={telemetry}
            history={history}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === "live" && (
          <LiveMonitoringPage
            telemetry={telemetry}
            history={history}
          />
        )}

        {activeTab === "health" && (
          <MachineHealthPage
            telemetry={telemetry}
          />
        )}

        {activeTab === "predictions" && (
          <PredictionsPage
            telemetry={telemetry}
          />
        )}

        {activeTab === "analytics" && (
          <AnalyticsPage />
        )}

        {activeTab === "maintenance" && (
          <MaintenancePage
            telemetry={telemetry}
          />
        )}

        {activeTab === "data" && (
          <SensorDataPage />
        )}

        {activeTab === "quality" && (
          <QualityControlPage telemetry={telemetry} />
        )}

        {activeTab === "datasets" && <DatasetsPage user={user} />}
      </div>
    </div>
  );
}


export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("pm_token");
    if (!token) { setChecking(false); return; }
    authMe(token).then(u => { setUser(u); localStorage.setItem("pm_user", JSON.stringify(u)); })
      .catch(() => { localStorage.removeItem("pm_token"); localStorage.removeItem("pm_user"); })
      .finally(() => setChecking(false));
  }, []);
  const logout = () => { localStorage.removeItem("pm_token"); localStorage.removeItem("pm_user"); setUser(null); };
  if (checking) return <div className="app-loading">Loading PaperMill 4.0…</div>;
  return user ? <DashboardApp user={user} onLogout={logout} /> : <Portal onAuthenticated={setUser} />;
}
