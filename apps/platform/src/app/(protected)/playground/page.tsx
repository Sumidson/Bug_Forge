import type { Metadata } from "next";
import Link from "next/link";
import { PracticeAppCard } from "@/components/workspace/practice-app-card";
import { getPracticeApp, practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Testing playground" };

export default async function PlaygroundPage({ searchParams }: { searchParams: Promise<{ app?: string }> }) {
  const { app: appCode } = await searchParams;
  const selectedApp = appCode ? getPracticeApp(appCode) : undefined;
  const visibleApps = selectedApp ? [selectedApp] : practiceApps;
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">SANDBOX ENVIRONMENTS</p><h1>{selectedApp ? `${selectedApp.name} practice` : "Testing playground"}</h1><p className="workspace-subtitle">Launch an independent app, check its learner requirements, or start a QA record.</p></div>{selectedApp && <Link className="button button-outline" href="/playground">All practice apps</Link>}</div><div className="qa-practice-grid">{visibleApps.map((app) => <PracticeAppCard key={app.code} app={app} />)}</div><div className="workspace-inline-notice"><span className="workspace-safe-dot" /><p>Each app is independently deployed and stores practice data in its own browser origin. Start its configured server before launch. Reset links open the app local account control.</p></div></div>;
}
