import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Gallery } from "./gallery/Gallery";
import "./preview.css";
import "./editor-demo.css";

// ?view=… keeps the original batch pages (the e2e and accessibility suites use them);
// everything else opens the gallery.
const App = lazy(() => import("./App").then((m) => ({ default: m.App })));
const legacy = new URLSearchParams(location.search).has("view");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {legacy ? (
      <Suspense fallback={null}>
        <App />
      </Suspense>
    ) : (
      <Gallery />
    )}
  </StrictMode>,
);
