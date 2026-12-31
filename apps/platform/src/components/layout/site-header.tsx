"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { AccountMenu } from "@/components/layout/account-menu";
import { Brand } from "./brand";

const links = [{ href: "/", label: "Home" }, { href: "/about", label: "About us" }, { href: "/features", label: "Features" }];

export function SiteHeader({ user }: { user: { name: string; email: string } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <div className="nav-shell">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={path === link.href ? "page" : undefined}
              className={path === link.href ? "nav-link active" : "nav-link"}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="nav-actions">
          {user ? <AccountMenu user={user} /> : <>
            <Link href="/login" className="login-link">Log in</Link>
            <Link href="/register" className="button button-small">
              Get started <ArrowUpRight size={16} />
            </Link>
          </>}
          <button
            className="menu-toggle"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.nav
            id="mobile-navigation"
            className="mobile-nav"
            aria-label="Mobile navigation"
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={path === link.href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {user ? <>
              <Link href="/account" onClick={() => setOpen(false)}>Dashboard</Link>
              <Link href="/settings" onClick={() => setOpen(false)}>Settings</Link>
            </> : <>
              <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
              <Link className="mobile-cta" href="/register" onClick={() => setOpen(false)}>
                Get started <ArrowUpRight size={16} />
              </Link>
            </>}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
