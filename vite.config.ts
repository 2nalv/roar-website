import { defineConfig } from "vite";

// Relative paths, so the built site works on GitHub Pages
// (https://<user>.github.io/<repo>/) and on any other host.
export default defineConfig({
  base: "./",
});
