const API_BASE = "http://localhost:8000/api";

export async function fetchLatestTelemetry() {
  try {
    const res = await fetch(`${API_BASE}/latest`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchLatestTelemetry error:", err);
    return null;
  }
}

export async function fetchHistory(limit = 60) {
  try {
    const res = await fetch(`${API_BASE}/history?limit=${limit}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchHistory error:", err);
    return [];
  }
}

export async function fetchAlerts(limit = 50) {
  try {
    const res = await fetch(`${API_BASE}/alerts?limit=${limit}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchAlerts error:", err);
    return [];
  }
}

export async function acknowledgeAlert(alertId) {
  try {
    const res = await fetch(`${API_BASE}/alerts/${alertId}/acknowledge`, { method: "POST" });
    return await res.json();
  } catch (err) {
    console.error("acknowledgeAlert error:", err);
    return null;
  }
}

export async function fetchAnalytics(range = "24h") {
  try {
    const res = await fetch(`${API_BASE}/analytics?time_range=${range}`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchAnalytics error:", err);
    return null;
  }
}

export async function fetchModelInfo() {
  try {
    const res = await fetch(`${API_BASE}/model/info`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchModelInfo error:", err);
    return null;
  }
}

export async function fetchMaintenanceLogs() {
  try {
    const res = await fetch(`${API_BASE}/maintenance/logs`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchMaintenanceLogs error:", err);
    return [];
  }
}

export async function addMaintenanceLog(data) {
  try {
    const res = await fetch(`${API_BASE}/maintenance/logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch (err) {
    console.error("addMaintenanceLog error:", err);
    return null;
  }
}

export async function fetchSimulationStatus() {
  try {
    const res = await fetch(`${API_BASE}/simulation/status`);
    if (!res.ok) throw new Error(`HTTP error ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("fetchSimulationStatus error:", err);
    return { is_running: false, mode: "NORMAL", data_source: "SIMULATION" };
  }
}

export async function startSimulation(mode = "NORMAL") {
  try {
    const res = await fetch(`${API_BASE}/simulation/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    return await res.json();
  } catch (err) {
    console.error("startSimulation error:", err);
    return null;
  }
}

export async function stopSimulation() {
  try {
    const res = await fetch(`${API_BASE}/simulation/stop`, { method: "POST" });
    return await res.json();
  } catch (err) {
    console.error("stopSimulation error:", err);
    return null;
  }
}

export async function setSimulationMode(mode) {
  try {
    const res = await fetch(`${API_BASE}/simulation/set-mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    return await res.json();
  } catch (err) {
    console.error("setSimulationMode error:", err);
    return null;
  }
}

export async function postSensorData(payload) {
  try {
    const res = await fetch(`${API_BASE}/sensor-data`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error("postSensorData error:", err);
    return null;
  }
}


async function authRequest(path, body) {
  const res = await fetch(`${API_BASE}/auth/${path}`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.detail?.message || data.detail || "Authentication failed");
  return data;
}
export const authLogin = (body) => authRequest("login", body);
export const authSignup = (body) => authRequest("signup", body);
export async function authMe(token) {
  const res = await fetch(`${API_BASE}/auth/me`, {headers:{Authorization:`Bearer ${token}`}});
  if (!res.ok) throw new Error("Session expired"); return res.json();
}
export async function fetchDatasets(token) {
  const res = await fetch(`${API_BASE}/datasets`, {headers:{Authorization:`Bearer ${token}`}});
  const data = await res.json().catch(()=>({})); if(!res.ok) throw new Error(data.detail || "Unable to load datasets"); return data;
}
export async function uploadDataset(token, file) {
  const form = new FormData(); form.append("file", file);
  const res = await fetch(`${API_BASE}/datasets/upload`, {method:"POST",headers:{Authorization:`Bearer ${token}`},body:form});
  const data = await res.json().catch(()=>({})); if(!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail)); return data;
}
export async function trainDataset(token, id) {
  const res = await fetch(`${API_BASE}/datasets/${id}/train`, {method:"POST",headers:{Authorization:`Bearer ${token}`}});
  const data = await res.json().catch(()=>({})); if(!res.ok) throw new Error(data.detail || "Model training failed"); return data;
}
