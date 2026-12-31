"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyTextButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { setCopied(false); }
  }
  return <button className="workspace-copy-button" type="button" onClick={copy} aria-label={`${label} ${value}`}>
    {copied ? <Check size={13} /> : <Copy size={13} />}{copied ? "Copied" : label}
  </button>;
}
