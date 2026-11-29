import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5181, strictPort: true,
    proxy: { "/api": "http://localhost:8791" },
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
} as never);
