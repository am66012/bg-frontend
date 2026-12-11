import axios from "axios";

/**
 * API client. In dev, Vite proxies /api → bg-backend (localhost:4000). In production the Cloudflare
 * Worker proxies /api → Render, so the session cookie is always same-origin.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "/api",
  withCredentials: true,
  timeout: 20000,
});

/** Human-readable message from an API error (NestJS shape: { message: string | string[] }). */
export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (error.code === "ECONNABORTED") return "The server took too long to respond. It may be waking up — try again.";
  if (!error.response) return "Can't reach the server. Check your connection.";
  const msg = error.response.data?.message;
  if (Array.isArray(msg)) return msg[0];
  if (typeof msg === "string") return msg;
  return fallback;
}

/** GET helper returning data. */
export const get = (url, params) => api.get(url, { params }).then((r) => r.data);
