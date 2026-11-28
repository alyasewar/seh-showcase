import { defineConfig } from "vite";
import { resolve } from "node:path";

// Relative base: the same build works at a GitHub Pages project path
// (user.github.io/repo/) or at a domain root.
export default defineConfig({
  base: "./",
  build: {
    rollupOptions: { input: { index: resolve(__dirname, "index.html"), story: resolve(__dirname, "story.html"), lab: resolve(__dirname, "lab.html"), file: resolve(__dirname, "file.html") } },
    chunkSizeWarningLimit: 1500,
  },
});
