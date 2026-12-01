import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// En GitHub Pages el sitio vive en /pura-vida-arcade/.
// En local, `vite` y `vite preview` usan la raíz.
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === "build" ? "/pura-vida-arcade/" : "/",
}));
