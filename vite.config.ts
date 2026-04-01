import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    // Code splitting for better performance
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunk: React core
          "vendor-react": ["react", "react-dom"],
          // Vendor chunk: Animation library
          "vendor-motion": ["framer-motion"],
          // Vendor chunk: UI icons
          "vendor-icons": ["lucide-react"],
          // Vendor chunk: Query library
          "vendor-query": ["@tanstack/react-query"],
          // Excel export (only needed in admin)
          "vendor-excel": ["exceljs"],
        },
      },
    },
    // Increase warning threshold (exceljs is large)
    chunkSizeWarningLimit: 1000,
  },
});
