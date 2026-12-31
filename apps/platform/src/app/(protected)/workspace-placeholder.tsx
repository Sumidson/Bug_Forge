import Link from "next/link";
import { ArrowLeft, CircleDashed, Sparkles } from "lucide-react";

export function WorkspacePlaceholder({ title, eyebrow, description }: { title: string; eyebrow: string; description: string }) {
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">{eyebrow}</p><h1>{title}</h1><p className="workspace-subtitle">{description}</p></div></div><section className="workspace-placeholder-card"><span className="workspace-placeholder-icon"><CircleDashed size={23} /></span><p className="workspace-eyebrow">PLANNED WORKSPACE AREA</p><h2>This section is not available yet.</h2><p>This area is reserved for a future BugForge phase. It does not contain sample records or simulated progress.</p><span className="workspace-planned-tag"><Sparkles size={14} /> Planned</span><Link href="/dashboard" className="workspace-text-link"><ArrowLeft size={15} /> Back to dashboard</Link></section></div>;
}
