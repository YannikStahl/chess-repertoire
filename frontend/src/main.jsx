import React from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

// The phone build (VITE_STANDALONE=1) is the study app: course + plan, offline,
// synced through GitHub. The desktop build is the full app with the editor.
const STANDALONE = import.meta.env.VITE_STANDALONE === "1";

const root = createRoot(document.getElementById("root"));
(STANDALONE ? import("./StudyApp.jsx") : import("./App.jsx")).then(({ default: Root }) =>
  root.render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>,
  ),
);

if (STANDALONE && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));
}
