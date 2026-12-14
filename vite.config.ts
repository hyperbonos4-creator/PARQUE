import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      output: {
        // three.js in its own long-cached chunk; the app code stays small.
        manualChunks: (id) => (id.includes("node_modules/three") ? "three" : undefined),
      },
    },
    chunkSizeWarningLimit: 700,
  },
  server: {
    host: "0.0.0.0",
    port: 4178,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: "0.0.0.0",
    port: 4178,
    strictPort: true,
    allowedHosts: true,
  },
});
