import { defineConfig } from "vite";
import { resolve } from "node:path";

// Relative base: the same build works at a GitHub Pages project path
// (user.github.io/repo/) or at a domain root.
export default defineConfig({
  base: "./",
  build: {
    rollupOptions: { input: { index: resolve(__dirname, "index.html"), try: resolve(__dirname, "try.html") } },
    chunkSizeWarningLimit: 1500,
  },
});
