import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react-runtime",
              test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },

  server: {
    port: 5173,
    strictPort: true,

    proxy: {
      "/api": {
        target:"http://127.0.0.1:8080",
        // target: "http://localhost:8081",
        changeOrigin: true,
      },
    },
  },
});
