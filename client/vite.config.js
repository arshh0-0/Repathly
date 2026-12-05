import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Injects all generated static build assets (JS, CSS, SVG) into dist/sw.js
 * so the Service Worker precaches the complete app shell on first install.
 */
function precacheServiceWorkerPlugin() {
  return {
    name: "precache-service-worker",
    apply: "build",
    closeBundle() {
      const distDir = path.resolve("dist");
      const swPath = path.join(distDir, "sw.js");
      if (!fs.existsSync(swPath)) return;

      const precacheUrls = new Set(["/", "/index.html"]);
      const assetsDir = path.join(distDir, "assets");

      if (fs.existsSync(path.join(distDir, "favicon.svg"))) {
        precacheUrls.add("/favicon.svg");
      }
      if (fs.existsSync(path.join(distDir, "repathly-logo.png"))) {
        precacheUrls.add("/repathly-logo.png");
      }

      if (fs.existsSync(assetsDir)) {
        for (const file of fs.readdirSync(assetsDir)) {
          if (/\.(js|css|svg|png|woff2?)$/i.test(file)) {
            precacheUrls.add(`/assets/${file}`);
          }
        }
      }

      const sortedUrls = Array.from(precacheUrls).sort();
      const buildHash = crypto
        .createHash("sha256")
        .update(sortedUrls.join("|"))
        .digest("hex")
        .slice(0, 10);

      let swSource = fs.readFileSync(swPath, "utf8");
      swSource = swSource.replace(
        /const CACHE_NAME = "[^"]+";/,
        `const CACHE_NAME = "statesync-shell-${buildHash}";`,
      );
      swSource = swSource.replace(
        /const PRECACHE_URLS = \[[^\]]*\];/,
        `const PRECACHE_URLS = ${JSON.stringify(sortedUrls)};`,
      );
      fs.writeFileSync(swPath, swSource, "utf8");
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), precacheServiceWorkerPlugin()],
});
