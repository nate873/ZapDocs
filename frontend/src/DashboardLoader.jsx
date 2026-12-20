import React, { useEffect, useState } from "react";
import { ZapDocsLogo } from "./Header.jsx";

// Use ZapDocs' existing lightning mark wherever it is placed in the Vite app.
// The glob lets projects with a public/favicon.png build without a src asset.
let lightningMark = "/favicon.png";
try {
  const marks = import.meta.glob("./assets/favicon.png", {
    eager: true, query: "?url", import: "default"
  });
  lightningMark = marks["./assets/favicon.png"] || lightningMark;
} catch {
  // Non-Vite preview/test environments can still use the public icon.
}

const styles = `
.zdl-screen {
  position: fixed; inset: 0; z-index: 10000;
  display: grid; place-items: center; overflow: hidden;
  isolation: isolate; color: #fff; box-sizing: border-box;
  background: radial-gradient(ellipse at 50% 43%, #192858 0%, #101a37 33%, #090e20 76%);
  font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
}
.zdl-screen *, .zdl-screen *::before, .zdl-screen *::after { box-sizing: border-box; }
.zdl-screen.zdl-leaving { pointer-events: none; animation: zdl-exit .22s ease-in forwards; }
.zdl-content { display: grid; justify-items: center; width: min(86vw, 360px); padding: 24px 12px; text-align: center; }
.zdl-emblem { position: relative; display: grid; place-items: center; width: 196px; height: 196px; isolation: isolate; }
.zdl-halo { position: absolute; inset: -14%; z-index: -2; border-radius: 50%;
  background: radial-gradient(circle, #7b99ff62 0%, #5559ff25 29%, transparent 67%);
  animation: zdl-halo 2.8s ease-in-out infinite;
}
.zdl-ring { position: absolute; inset: 14%; z-index: -1; border: 1px solid #849cff30; border-radius: 50%;
  box-shadow: inset 0 0 24px #718bff16, 0 0 25px #718bff15; animation: zdl-ring 2.8s ease-out infinite; }
.zdl-spark { position: absolute; z-index: -1; width: 66px; height: 44px;
  background: #a9c4ff; clip-path: polygon(0 0, 39% 38%, 28% 42%, 71% 66%, 61% 70%, 100% 100%, 48% 76%, 56% 68%, 17% 42%, 30% 37%);
  filter: drop-shadow(0 0 6px #7d99ff); opacity: 0;
  animation: zdl-spark 2.8s ease-in-out infinite; transform-origin: center;
}
.zdl-spark.one { top: 10%; right: 4%; transform: rotate(95deg); }
.zdl-spark.two { bottom: 12%; left: 2%; transform: rotate(-78deg); animation-delay: .18s; }
.zdl-mark { display: block; width: 108px; height: 108px; object-fit: contain;
  filter: drop-shadow(0 0 12px #7796ff99) drop-shadow(0 0 27px #575bff60);
  animation: zdl-energize 2.8s ease-in-out infinite;
}
.zdl-fallback { display: grid; place-items: center; padding: 12px 15px; border-radius: 13px; background: #fff;
  box-shadow: 0 0 30px #5b7dff80; animation: zdl-energize 2.8s ease-in-out infinite; }
.zdl-brand { font-weight: 750; font-size: 30px; line-height: 1.12; letter-spacing: -.045em; margin: -5px 0 10px; color: #fff; }
.zdl-screen .zdl-message { font-size: 13px; color: #c2cbe0; letter-spacing: .01em; line-height: 1.5; margin: 12px 0 20px; }
.zdl-progress { width: 112px; height: 3px; border-radius: 8px; position: relative; overflow: hidden; background: #53638740; }
.zdl-progress::after { content: ""; position: absolute; top: 0; left: 0; bottom: 0; width: 46%; border-radius: inherit;
  background: linear-gradient(90deg, #5d6cff, #b9d5ff); animation: zdl-progress 1.45s ease-in-out infinite; }
@keyframes zdl-energize {
  0%, 100% { opacity: .86; transform: scale(.97); filter: drop-shadow(0 0 10px #7796ff99) drop-shadow(0 0 23px #575bff60); }
  38% { opacity: 1; transform: scale(1.035); filter: drop-shadow(0 0 17px #93baff) drop-shadow(0 0 39px #596cffbb); }
  62% { opacity: .95; transform: scale(1.01); filter: drop-shadow(0 0 12px #7796ffb0) drop-shadow(0 0 27px #575bff80); }
}
@keyframes zdl-halo { 0%, 100% { opacity: .6; transform: scale(.82); } 38% { opacity: 1; transform: scale(1.10); } 70% { opacity: .75; transform: scale(1); } }
@keyframes zdl-ring { 0% { opacity: .5; transform: scale(.84); } 50% { opacity: .7; } 90%, 100% { opacity: 0; transform: scale(1.27); } }
@keyframes zdl-spark { 0%, 100% { opacity: 0; } 23% { opacity: .05; } 38% { opacity: .78; } 70% { opacity: 0; } }
@keyframes zdl-progress { 0% { transform: translateX(-105%); } 100% { transform: translateX(225%); } }
@keyframes zdl-exit { to { opacity: 0; visibility: hidden; } }
@media (prefers-reduced-motion: reduce) {
  .zdl-screen, .zdl-screen *, .zdl-screen *::after { animation: none !important; }
  .zdl-ring, .zdl-spark { display: none; }
  .zdl-progress::after { left: 27%; }
}
`;

export default function DashboardLoader({
  message = "Opening your workspace…",
  leaving = false,
}) {
  const [imageUnavailable, setImageUnavailable] = useState(false);

  return (
    <div className={`zdl-screen${leaving ? " zdl-leaving" : ""}`}
      role="status" aria-live="polite" aria-atomic="true"
      aria-hidden={leaving ? true : undefined}>
      <style>{styles}</style>
      <div className="zdl-content">
        <div className="zdl-emblem" aria-hidden="true">
          <span className="zdl-halo" />
          <span className="zdl-ring" />
          <span className="zdl-spark one" />
          <span className="zdl-spark two" />
          {imageUnavailable ? (
            <div className="zdl-fallback"><ZapDocsLogo width={156} height={44} /></div>
          ) : (
            <img className="zdl-mark" src={lightningMark} alt=""
              onError={() => setImageUnavailable(true)} />
          )}
        </div>
        {!imageUnavailable && <div className="zdl-brand" aria-hidden="true">ZapDocs</div>}
        <p className="zdl-message">{message}</p>
        <div className="zdl-progress" aria-hidden="true" />
      </div>
    </div>
  );
}

// One entrance per workspace mount; sidebar navigation does not remount it.
// Data requests proceed behind the loader, and a slow loan list cannot keep
// the workspace covered indefinitely. No artificial wait for reduced motion.
export function useDashboardEntrance(ready, enabled = true) {
  const [motionReduced] = useState(() =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [stage, setStage] = useState(() => enabled && !motionReduced ? "loading" : "done");
  const [minimumReached, setMinimumReached] = useState(false);

  useEffect(() => {
    if (stage !== "loading") return;
    const minimum = window.setTimeout(() => setMinimumReached(true), 750);
    const maximum = window.setTimeout(() => setStage(current =>
      current === "loading" ? "leaving" : current
    ), 1650);
    return () => {
      window.clearTimeout(minimum);
      window.clearTimeout(maximum);
    };
  }, [stage]);

  useEffect(() => {
    if (stage === "loading" && ready && minimumReached) setStage("leaving");
  }, [stage, ready, minimumReached]);

  useEffect(() => {
    if (stage !== "leaving") return;
    const timer = window.setTimeout(() => setStage("done"), 220);
    return () => window.clearTimeout(timer);
  }, [stage]);

  return stage;
}
