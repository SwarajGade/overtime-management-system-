import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const isIntranet = mode === "intranet";
  return {
    plugins: [react()],

    server: {
      host: isIntranet 
      ? "0.0.0.0"
      : "127.0.0.1",
      port: 5173,
      strictPort: true,

      proxy: {
        "/api": {
          target:"http://127.0.0.1:8082" ,
          changeOrigin: true,
        },
      },
    },
  };
});
