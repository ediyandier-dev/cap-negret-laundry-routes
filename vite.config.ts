import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { VitePWA } from "vite-plugin-pwa";

// BASE_PATH lo pone el workflow de GitHub Pages (/<nombre-del-repo>/). En local es "/".
const base = process.env['BASE_PATH'] ?? "/";

export default defineConfig({
  base,
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    tsconfigPaths(),
    VitePWA({
      strategies: "generateSW", filename: "sw.js", registerType: "autoUpdate", injectRegister: null,
      devOptions: { enabled: false }, manifest: false,
      workbox: {
        globPatterns: ["**/*.{js,css,png,webmanifest}"],
        navigateFallback: null,
        runtimeCaching: [
          { urlPattern: ({ request }) => request.mode === "navigate", handler: "NetworkFirst", options: { cacheName: "reparto-pages", networkTimeoutSeconds: 4, expiration: { maxEntries: 30 } } },
          { urlPattern: ({ url }) => url.origin === self.location.origin && /\/assets\/.*-[\w-]+\.(js|css|png)$/.test(url.pathname), handler: "CacheFirst", options: { cacheName: "reparto-assets", expiration: { maxEntries: 150 } } },
        ],
      },
    }),
  ],
  resolve: { dedupe: ["react", "react-dom", "@tanstack/react-router", "@tanstack/react-query"] },
});
