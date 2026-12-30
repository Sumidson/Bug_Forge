import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <main className="auth-layout"><Link className="auth-back" href="/"><ArrowLeft size={16} /> Back to BugForge</Link><div className="auth-brand"><Link href="/" className="brand"><span className="brand-mark">b<span>.</span></span><span>bugforge</span></Link></div>{children}<p className="auth-footnote">Practice with purpose. Grow with every bug.</p></main>;
}
