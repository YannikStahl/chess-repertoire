import { defineConfig } from "vite";
import { cpSync } from "fs";
import react from "@vitejs/plugin-react";

// `vite build` — the desktop app (served by the backend).
// `vite build --mode phone` — the phone study app for GitHub Pages
//   (VITE_STANDALONE=1 from .env.phone; course + plan, offline, synced via GitHub).
const PHONE_BASE = "/chess-repertoire/";

// The phone build has its own public dir; Stockfish comes along from public/engine.
function copyEngine() {
  return {
    name: "copy-engine",
    writeBundle(opts) {
      cpSync("public/engine", `${opts.dir}/engine`, { recursive: true });
    },
  };
}

function phoneHtml() {
  return {
    name: "phone-html",
    transformIndexHtml(html) {
      return html
        .replace('content="width=device-width, initial-scale=1.0"', 'content="width=device-width, initial-scale=1.0, viewport-fit=cover"')
        .replace(
          "</head>",
          `    <link rel="manifest" href="${PHONE_BASE}manifest.webmanifest" />
    <link rel="icon" href="${PHONE_BASE}icon-192.png" />
    <link rel="apple-touch-icon" href="${PHONE_BASE}apple-touch-icon.png" />
    <meta name="theme-color" content="#232826" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Repertoire" />
  </head>`,
        );
    },
  };
}

export default defineConfig(({ mode }) => {
  const phone = mode === "phone";
  return {
    base: phone ? PHONE_BASE : "/",
    publicDir: phone ? "public-phone" : "public",
    build: phone ? { outDir: "dist-phone", emptyOutDir: true } : {},
    plugins: [react(), phone && phoneHtml(), phone && copyEngine()].filter(Boolean),
    server: {
      port: 5173,
      proxy: {
        "/api": "http://localhost:3001",
      },
    },
  };
});
