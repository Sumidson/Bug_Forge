import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/layout/brand";
import { HeroVisual } from "@/components/landing/hero-visual";
import { PublicQaAssistant } from "@/components/layout/public-qa-assistant";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="auth-layout">
      <div className="auth-visual-backdrop" aria-hidden="true"><div className="hero-art auth-hero-art"><HeroVisual backgroundOnly /></div></div>
      <Link className="auth-back" href="/"><ArrowLeft size={16} /> Back to BugForge</Link>
      <div className="auth-brand"><Brand /></div>
      {children}
      <p className="auth-footnote">Practice with purpose. Grow with every bug.</p>
      <PublicQaAssistant />
    </main>
  );
}
