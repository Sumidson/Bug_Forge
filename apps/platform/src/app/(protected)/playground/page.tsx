import type { Metadata } from "next";
import { PracticeAppCard } from "@/components/workspace/practice-app-card";
import { practiceApps } from "@/lib/workspace/practice-apps";

export const metadata: Metadata = { title: "Testing playground" };

export default function PlaygroundPage() {
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">SANDBOX ENVIRONMENTS</p><h1>Testing playground</h1><p className="workspace-subtitle">Launch an independent app, check its learner requirements, or start a QA record.</p></div></div><div className="qa-practice-grid">{practiceApps.map((app) => <PracticeAppCard key={app.code} app={app} />)}</div><div className="workspace-inline-notice"><span className="workspace-safe-dot" /><p>Each app is independently deployed and stores practice data in its own browser origin. Start its configured server before launch. Reset links open the app’s own local account control.</p></div></div>;
}
