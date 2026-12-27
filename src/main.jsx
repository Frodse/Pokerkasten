import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/bricolage-grotesque/latin-600.css";
import "@fontsource/bricolage-grotesque/latin-800.css";
import "@fontsource/instrument-sans/latin-400.css";
import "@fontsource/instrument-sans/latin-600.css";
import "./styles/tokens.css";
import "./styles/app.css";
import "./styles/v2.css";
import "./styles/v3.css";
import "./styles/fun.css";
import "./styles/menue.css";
import { lazy, Suspense } from "react";
import PokerKasten from "./App.jsx";

// Nur beim Entwickeln (npm run dev): /?preview=v2 bzw. /?preview=v3 zeigt
// Version 2 bzw. 3 mit einem gerechneten Spielstand, ohne Server;
// /?preview=menue das neue Menü. In der fertigen App nicht enthalten.
const preview = import.meta.env.DEV && new URLSearchParams(window.location.search).get("preview");
const Preview = preview === "v2" ? lazy(() => import("./v2/Preview.jsx"))
  : preview === "v3" ? lazy(() => import("./v3/Preview.jsx"))
  : preview === "menue" ? lazy(() => import("./menue/Preview.jsx")) : null;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {Preview ? <Suspense fallback={null}><Preview /></Suspense> : <PokerKasten />}
  </StrictMode>
);

// Offline-Start (src/sw.js), nur in der fertigen App, nicht in der Vorschau
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
