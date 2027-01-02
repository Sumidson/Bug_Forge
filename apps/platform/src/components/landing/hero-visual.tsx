"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bug, Check, CircleDot, ClipboardCheck, FileWarning, FlaskConical, GitBranch, ShieldCheck } from "lucide-react";

const notices = [
  { level: "High severity", message: "A report is ready for review", tone: "high" },
  { level: "Medium severity", message: "Evidence is ready for a second look", tone: "medium" },
  { level: "Low severity", message: "Button label has a typo", tone: "low" },
];

export function HeroVisual({ backgroundOnly = false }: { backgroundOnly?: boolean }) {
  const visualRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const pendingPointer = useRef<{ x: number; y: number } | null>(null);
  const [noticeIndex, setNoticeIndex] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const interval = window.setInterval(() => {
      setNoticeIndex((current) => (current + 1) % notices.length);
    }, 3400);

    return () => {
      window.clearInterval(interval);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const visual = visualRef.current;
    if (!visual) return;
    const bounds = visual.getBoundingClientRect();
    pendingPointer.current = {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    };
    if (frameRef.current !== null) return;
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null;
      const point = pendingPointer.current;
      const currentVisual = visualRef.current;
      const preview = previewRef.current;
      if (!point || !currentVisual || !preview) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const width = currentVisual.clientWidth || 1;
      const height = currentVisual.clientHeight || 1;
      currentVisual.style.setProperty("--spot-x", `${point.x}px`);
      currentVisual.style.setProperty("--spot-y", `${point.y}px`);
      const rotateY = ((point.x / width) - 0.5) * 14;
      const rotateX = (0.5 - (point.y / height)) * 10;
      preview.style.transform = `translateX(0) perspective(700px) rotateY(${rotateY.toFixed(2)}deg) rotateX(${rotateX.toFixed(2)}deg)`;
    });
  };

  const onPointerLeave = () => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    pendingPointer.current = null;
    visualRef.current?.style.setProperty("--spot-x", "50%");
    visualRef.current?.style.setProperty("--spot-y", "40%");
    if (previewRef.current) previewRef.current.style.transform = "translateX(0) perspective(700px) rotateY(0deg) rotateX(0deg)";
  };

  const notice = notices[noticeIndex];

  return (
      <div className={`hero-visual${backgroundOnly ? " hero-visual-auth" : ""}`} ref={visualRef} onPointerMove={backgroundOnly ? undefined : onPointerMove} onPointerLeave={backgroundOnly ? undefined : onPointerLeave}>
      <div className="hero-spotlight" />
      <svg className="hero-network-svg" viewBox="0 0 1120 340" preserveAspectRatio="none" aria-hidden="true">
        <path id="hero-report-path" className="hero-network-wire" d="M0 250H67Q89 250 98 210L112 165H170" />
        <path id="hero-retest-upper" className="hero-network-wire" d="M950 165H1004Q1017 165 1017 110T1040 60H1120" />
        <path id="hero-retest-mid" className="hero-network-wire" d="M1004 165H1120" />
        <path id="hero-retest-lower" className="hero-network-wire" d="M950 165Q1017 165 1017 220T1040 270H1120" />
        <text x="52" y="155">Report</text><text x="1020" y="155">Retest</text>
        <g className="hero-network-particles">
          <circle r="4"><animateMotion dur="3s" repeatCount="indefinite"><mpath href="#hero-report-path" /></animateMotion></circle>
          <circle r="4"><animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#hero-retest-upper" /></animateMotion></circle>
          <circle r="4"><animateMotion dur="2s" repeatCount="indefinite"><mpath href="#hero-retest-mid" /></animateMotion></circle>
          <circle r="4"><animateMotion dur="3.4s" repeatCount="indefinite"><mpath href="#hero-retest-lower" /></animateMotion></circle>
        </g>
      </svg>

      {backgroundOnly && <div className="auth-visual-panel" />}

      <div key={noticeIndex} className={`hero-demo-notice tone-${notice.tone}`} aria-hidden="true">
        <span className="hero-demo-notice-icon"><Bug size={16}/></span>
        <span><b>{notice.level}</b><small>{notice.message}</small></span>
        <i />
      </div>

      <div className="hero-radar" aria-hidden="true">
        <span className="hero-radar-ring"/><span className="hero-radar-ring delayed"/>
        <span className="hero-radar-core"><Bug size={25}/></span>
      </div>

      {!backgroundOnly && <div className="preview-window" ref={previewRef} aria-label="BugForge QA assignment preview">
        <div className="preview-top"><div className="window-dots"><i/><i/><i/></div><span>bugforge / assignment-01</span><span className="preview-live"><span/> SESSION PREVIEW</span></div>
        <div className="preview-body">
          <aside className="preview-rail" aria-hidden="true"><span className="rail-logo"><Bug size={15}/></span><span className="rail-icon current"><ClipboardCheck size={15}/></span><span className="rail-icon"><FlaskConical size={15}/></span><span className="rail-icon"><FileWarning size={15}/></span><span className="rail-icon"><GitBranch size={15}/></span></aside>
          <section className="preview-content">
            <div className="preview-breadcrumb">ASSIGNMENT <span>/</span> SHOPFLOW CHECKOUT</div>
            <div className="preview-title"><div><span className="status-pill"><span/> IN PROGRESS</span><h3>Checkout flow validation</h3><p>Verify the order path and document what you observe.</p></div><Link href="/bug-reports/new" className="preview-action">New report <ArrowUpRight size={13}/></Link></div>
            <div className="preview-grid">
              <div className="test-list"><div className="preview-label">TEST CASES <span>03</span></div><div className="test-row"><span className="check-box checked"><Check size={11}/></span><span>Product details load</span><span className="result-pass">PASS</span></div><div className="test-row"><span className="check-box checked"><Check size={11}/></span><span>Cart quantity updates</span><span className="result-pending">READY</span></div><div className="test-row"><span className="check-box"/><span>Order confirmation</span><span className="result-pending">TODO</span></div><div className="progress-note"><span className="progress-track"><i/></span><span>1 of 3 executed</span></div></div>
              <div className="defect-card"><div className="preview-label">REPORT CHECKLIST <span className="defect-dot"><CircleDot size={13}/></span></div><div className="defect-severity"><span className="severity-mark"><Check size={12}/></span><span><b>Evidence attached</b><small>Draft report · ready to review</small></span><span className="severity-badge">DRAFT</span></div><div className="report-snippet"><b>Expected</b><span>State what should happen.</span></div><div className="report-snippet"><b>Observed</b><span>Describe what you saw.</span></div></div>
            </div>
            <div className="relay-runner"><div className="relay-runner-head"><span>LIVE TEST RUN</span><span><i/> RUNNING</span></div><div className="relay-runner-track"><i/></div><div className="relay-runner-steps"><span><b>01</b>Browse</span><span><b>02</b>Cart</span><span><b>03</b>Checkout</span><span><b>04</b>Verify</span></div></div>
          </section>
        </div>
        <div className="preview-bottom"><span><ShieldCheck size={14}/> Guided by your assignment brief</span><span><span className="mini-avatar">QL</span> QA Lead review available</span></div>
      </div>}
    </div>
  );
}
