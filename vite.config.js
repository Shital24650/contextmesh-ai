import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "static/hello-world",
  plugins: [react()],
  build: {
    outDir: "build",
    emptyOutDir: true
  }
});
