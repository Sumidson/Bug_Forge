"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, LayoutDashboard, Settings2 } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";

export function AccountMenu({ user }: { user: { name: string; email: string } }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  return (
    <div className="account-menu" ref={root} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
      <button
        className="account-menu-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="account-menu-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="account-avatar" aria-hidden="true">{initials || "A"}</span>
        <span className="account-menu-name">{user.name}</span>
        <ChevronDown className={open ? "account-menu-chevron is-open" : "account-menu-chevron"} size={15} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && <motion.div
          id="account-menu-panel"
          className="account-menu-panel"
          initial={reduceMotion ? false : { opacity: 0, y: -5, scale: .98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: .98 }}
          transition={{ duration: reduceMotion ? 0 : .15 }}
        >
          <div className="account-menu-identity">
            <strong>{user.name}</strong>
            {user.email && <span>{user.email}</span>}
          </div>
          <div className="account-menu-divider" />
          <Link href="/dashboard" className="account-menu-link" onClick={() => setOpen(false)}>
            <LayoutDashboard size={16} /> Dashboard
          </Link>
          <Link href="/settings" className="account-menu-link" onClick={() => setOpen(false)}>
            <Settings2 size={16} /> Settings
          </Link>
          <div className="account-menu-divider" />
          <LogoutButton className="account-menu-logout" onSignedOut={() => setOpen(false)} />
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}
