import Link from "next/link";
import { Bug } from "lucide-react";

export function Brand() {
  return <Link href="/" className="brand" aria-label="BugForge home"><span className="brand-mark"><Bug size={19} strokeWidth={2.4} /></span><span>bugforge<span className="brand-period">.</span></span></Link>;
}
