import Link from "next/link";
import { ArrowLeft, ArrowRight, Bug, Compass, Home, SearchX } from "lucide-react";

export default function NotFound() {
  return <main className="not-found-page"><div className="not-found-card"><Link className="not-found-brand" href="/"><span><Bug size={18} /></span>BugForge</Link><div className="not-found-mark" aria-hidden="true"><SearchX size={32} strokeWidth={1.5} /></div><p className="workspace-eyebrow">ERROR 404 · PAGE NOT FOUND</p><h1>This route hit a dead end.</h1><p className="not-found-copy">The page may have moved, the address may be mistyped, or the link may no longer be available.</p><div className="not-found-actions"><Link className="button" href="/"><Home size={16} />Go to homepage<ArrowRight size={15} /></Link><Link className="button button-outline" href="/dashboard"><Compass size={16} />Open workspace</Link></div><Link className="not-found-back" href="/"><ArrowLeft size={14} /> Back to BugForge</Link></div><div className="not-found-code" aria-hidden="true">404</div></main>;
}
