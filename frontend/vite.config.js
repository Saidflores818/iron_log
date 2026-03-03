import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  // ── PWA: el service worker y manifest se sirven desde la raíz ───────────
  publicDir: "public",   // carpeta donde viven sw.js, manifest.json e icons

  // ── Dev server ──────────────────────────────────────────────────────────
  server: {
    port: 5173,
    // Necesario para que el SW funcione en dev con HTTPS simulado
    headers: {
      "Service-Worker-Allowed": "/",
    },
  },

  // ── Build optimizations ─────────────────────────────────────────────────
  build: {
    rollupOptions: {
      output: {
        // Separar chunks para mejor caché
        manualChunks: {
          react: ["react", "react-dom"],
        },
      },
    },
  },
});