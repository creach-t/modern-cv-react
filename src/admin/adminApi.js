/**
 * Client des routes /admin/* du Worker api-llm (voir server-llm/src/assistant.js).
 * La clé admin est saisie dans la page et reste dans ce navigateur
 * (localStorage) : elle n'est JAMAIS dans le bundle, contrairement à la clé
 * publique du chat.
 */
import { API_BASE_URL } from "../studio/ai/aiClient";

const KEY_STORE = "studio_admin_key";

export const getAdminKey = () => {
  try {
    return localStorage.getItem(KEY_STORE) || "";
  } catch {
    return "";
  }
};
export const setAdminKey = (k) => {
  try {
    if (k) localStorage.setItem(KEY_STORE, k);
    else localStorage.removeItem(KEY_STORE);
  } catch {
    /* ignore */
  }
};

const call = async (path, { method = "GET", body, raw = false } = {}) => {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getAdminKey()}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (raw) {
    if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
    return res.text();
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status });
  }
  return data;
};

const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v != null) p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const adminApi = {
  stats: (days = 7) => call(`/admin/stats${qs({ days })}`),
  logs: (filters = {}) => call(`/admin/logs${qs(filters)}`),
  rateLog: (id, rating) => call(`/admin/logs/${id}`, { method: "PATCH", body: { rating } }),
  deleteLog: (id) => call(`/admin/logs/${id}`, { method: "DELETE" }),
  getConfig: () => call("/admin/config"),
  putConfig: (patch) => call("/admin/config", { method: "PUT", body: patch }),
  corrections: () => call("/admin/corrections"),
  addCorrection: (c) => call("/admin/corrections", { method: "POST", body: c }),
  updateCorrection: (id, c) => call(`/admin/corrections/${id}`, { method: "PUT", body: c }),
  deleteCorrection: (id) => call(`/admin/corrections/${id}`, { method: "DELETE" }),
  exportJsonl: () => call("/admin/export", { raw: true }),
  modelHealth: async () => {
    const res = await fetch(`${API_BASE_URL}/health/model`);
    return res.json().catch(() => ({ ok: false }));
  },
};
