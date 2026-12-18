import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Konfigurasi lingkungan pengembangan (Tabel 8.3):
// Frontend berjalan pada Vite Development Server port 5173,
// Backend Express.js pada port 5000.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Meneruskan permintaan /api/* ke Backend lokal agar tidak terkena CORS saat development.
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
});
