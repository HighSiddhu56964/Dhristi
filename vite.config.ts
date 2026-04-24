import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  root: "client",
  build: {
    outDir: "../dist-client",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
<<<<<<< HEAD
      "/api": "http://localhost:3000",
      "/graph": "http://localhost:3000",
      "/health": "http://localhost:3000",
      "/socket.io": {
        target: "http://localhost:3000",
        ws: true,
      },
=======
      "/graph": "http://localhost:3000",
      "/health": "http://localhost:3000",
>>>>>>> 6f18492272acb2396f6894ee2272150ee1f05ea0
    },
  },
});
