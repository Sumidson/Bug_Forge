import Link from "next/link";
import { Brand } from "./brand";

export function SiteFooter() {
  return <footer className="site-footer"><div className="footer-main"><div className="footer-about"><Brand /><p>A place to practice the craft of quality engineering, one thoughtful test at a time.</p></div><div className="footer-links"><span className="eyebrow">Explore</span><Link href="/">Home</Link><Link href="/about">About us</Link><Link href="/features">Features</Link></div><div className="footer-links"><span className="eyebrow">Your account</span><Link href="/login">Log in</Link><Link href="/register">Register</Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} BugForge</span><span>Made for curious testers.</span></div></footer>;
}
