import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Add this line to support @/ alias
      "@": path.resolve(__dirname, "src"),

      // Keep these if you're explicitly resolving React versions
      react: path.resolve(__dirname, "node_modules/react"),
      "react-dom": path.resolve(__dirname, "node_modules/react-dom")
    }
  },
  optimizeDeps: {
    include: ["react", "react-dom"]
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:7264",
        changeOrigin: true,
        secure: false
      }
    }
  }
});
