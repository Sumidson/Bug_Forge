import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { CursorMintGlow } from "@/components/ui/cursor-mint-glow";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "BugForge — Build QA skills by doing", template: "%s | BugForge" },
  description: "Practice software testing on realistic applications, learn professional QA workflows, and build experience you can show.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={inter.variable}><body><CursorMintGlow />{children}</body></html>;
}
