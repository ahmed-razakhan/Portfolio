import React, { useCallback, useState } from "react";
import ReactDOM from "react-dom/client";

import App from "./App";
import Loader from "./components/Loader";

import "./index.css";

function Root() {
  // "loading" -> "revealing" (site mounts under the sliding loader) -> "done"
  const [phase, setPhase] = useState("loading");
  const onReveal = useCallback(() => setPhase("revealing"), []);
  const onDone = useCallback(() => setPhase("done"), []);

  return (
    <>
      {phase !== "loading" && <App />}
      {phase !== "done" && <Loader onReveal={onReveal} onDone={onDone} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
