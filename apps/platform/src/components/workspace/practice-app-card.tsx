import Link from "next/link";
import { ArrowUpRight, BookOpenCheck, Bug, RotateCcw } from "lucide-react";
import { CopyTextButton } from "@/components/workspace/copy-text-button";
import type { practiceApps } from "@/lib/workspace/practice-apps";

type AppConfig = (typeof practiceApps)[number];
const requirements: Record<string, string[]> = {
  shopflow: ["Search, category, inclusive price filters and sorting should agree.", "Cart totals should match item quantity, coupon, shipping and discounts.", "Completed demo orders should appear in the same local profile."],
  tripdesk: ["Origin and destination differ; return dates cannot precede departure.", "Fare and passenger totals follow the published fare rules.", "A booking reference appears in local history and cancellation updates its status."],
  findesk: ["Balances use USD with two decimal places; money math uses cents.", "Transfer limits, available funds, fee and confirmation must agree.", "Transaction and statement totals reconcile with fictional account activity."],
};

export function PracticeAppCard({ app }: { app: AppConfig }) {
  const accountUrl = `${app.url.replace(/\/$/, "")}${app.accountRoute}`;
  return <article className="practice-app-card qa-practice-card"><div className="practice-app-top"><span className="practice-app-icon">{app.name.slice(0, 1)}</span><span className="practice-app-number">v{app.version}</span></div><p className="workspace-eyebrow">{app.domain}</p><h2>{app.name}</h2><p className="practice-app-description">{app.summary}</p><div className="qa-app-categories">{app.categories.map((category) => <span key={category}>{category}</span>)}</div><div className="qa-app-launch-row"><Link className="practice-app-link" href={app.url} target="_blank" rel="noreferrer">Launch {app.name}<ArrowUpRight size={15} /></Link><Link className="qa-icon-link" href={accountUrl} target="_blank" rel="noreferrer" aria-label={`Open ${app.name} account and sandbox reset`} title="Open app account / sandbox reset"><RotateCcw size={15} /></Link></div>
    <div className="qa-credentials"><strong>Dummy sign-in</strong><div><code>{app.credentials.email}</code><CopyTextButton value={app.credentials.email} label="Email" /></div><div><code>{app.credentials.password}</code><CopyTextButton value={app.credentials.password} label="Password" /></div><small>Fictional sandbox credentials only. Never use a real or reused password.</small></div>
    <details className="qa-app-details"><summary>Expected checks and API routes</summary><div className="qa-details-content"><ul>{requirements[app.code].map((item) => <li key={item}>{item}</li>)}</ul><p className="qa-api-heading">Available JSON API routes (no OpenAPI document is published)</p><div className="qa-api-links">{app.apiRoutes.map((route) => <code key={route}>{route}</code>)}</div><p className="qa-reset-note">Sandbox data stays in this app’s browser origin. Use the app’s own account page to clear it; this workspace can’t clear another app’s local storage.</p></div></details>
    <p className="qa-reset-note">Reset endpoint: <code>POST {app.resetRoute}</code> acknowledges the request; use the app account link above to clear its local browser data.</p><div className="qa-app-actions"><Link href={`/bug-reports/new?app=${app.code}&version=${app.version}`}><Bug size={14} /> Report a bug</Link><Link href={`/test-cases/new?app=${app.code}`}><BookOpenCheck size={14} /> Create test case</Link></div>
  </article>;
}
