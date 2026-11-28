import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // the 3D login scene (three.js) is one lazy chunk loaded only on /login; a bigger chunk there is intentional
  build: { chunkSizeWarningLimit: 650 },
  server: {
    port: 5173,
    // Calls to /api go to the backend
    proxy: { "/api": "http://localhost:5000" },
  },
});
