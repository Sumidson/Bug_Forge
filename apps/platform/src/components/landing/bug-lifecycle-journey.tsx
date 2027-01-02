"use client";

import { useEffect, useState } from "react";

const stages = ["Reported", "Fixing", "Retest"];

export function BugLifecycleJourney() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      setStage((current) => (current + 1) % stages.length);
    }, 2000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="workflow-journey-board" aria-label="Bug lifecycle: Reported, Fixing, Retest">
      <div className="workflow-journey-track">
        <div className="workflow-journey-stages">
          {stages.map((item) => <div className="workflow-journey-stage" key={item}>{item}</div>)}
        </div>
        <div className={`workflow-journey-ticket stage-${stage}`} aria-hidden="true">BUG-14</div>
      </div>
    </div>
  );
}
