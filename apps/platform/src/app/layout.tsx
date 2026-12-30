import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "BugForge — Build QA skills by doing", template: "%s | BugForge" },
  description: "Practice software testing on realistic applications, learn professional QA workflows, and build experience you can show.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
