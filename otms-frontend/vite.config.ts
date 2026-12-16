import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const isIntranet = mode === "intranet";
  return {
    plugins: [react()],

    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "mui", test: /node_modules[\\/]@mui[\\/]/, maxSize: 250000, priority: 20 },
              { name: "react", test: /node_modules[\\/](react|react-dom|react-router)[\\/]/, priority: 15 },
              { name: "vendor", test: /node_modules[\\/]/, maxSize: 250000, priority: 10 },
            ],
          },
        },
      },
    },

    server: {
      host: isIntranet 
      ? "0.0.0.0"
      : "127.0.0.1",
      port: Number(env.VITE_DEV_PORT || 5173),
      strictPort: true,

      proxy: {
        "/api": {
          target: env.VITE_API_PROXY_TARGET || "http://127.0.0.1:8080",
          changeOrigin: true,
        },
      },
    },
  };
});
