import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // Loaded only when someone connects a key. Without this, the dev server finds it at that moment and reloads the page.
  optimizeDeps: { include: ["@hedra/sdk"] },
});
