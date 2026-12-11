import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Where /api goes in dev. Override with API_PROXY=http://localhost:4010 npm run dev
const apiTarget = process.env.API_PROXY ?? "http://localhost:4000";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "src") },
  },
  server: {
    port: 5173,
    // Same-origin API in dev so the httpOnly session cookie just works (bg-backend on :4000).
    proxy: { "/api": { target: apiTarget, changeOrigin: false } },
  },
  preview: {
    proxy: { "/api": { target: apiTarget, changeOrigin: false } },
  },
});
