"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, Eye, EyeOff, Save } from "lucide-react";

type Candidate = { id: string; title: string; app_code: string; module: string; detail: string };

export function PortfolioManager({ initialSlug, initialPublic, initialFeaturedReports, initialFeaturedCases, reports, cases, applications }: {
  initialSlug: string;
  initialPublic: boolean;
  initialFeaturedReports: string[];
  initialFeaturedCases: string[];
  reports: Candidate[];
  cases: Candidate[];
  applications: Record<string, string>;
}) {
  const [slug, setSlug] = useState(initialSlug);
  const [isPublic, setIsPublic] = useState(initialPublic);
  const [featuredReports, setFeaturedReports] = useState(initialFeaturedReports);
  const [featuredCases, setFeaturedCases] = useState(initialFeaturedCases);
  const [origin, setOrigin] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const shareUrl = origin ? `${origin}/portfolio/${slug}` : `/portfolio/${slug}`;

  async function saveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusyKey("settings"); setMessage(""); setError("");
    try {
      const response = await fetch("/api/portfolio/settings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, isPublic }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Settings could not be saved.");
      setSlug(result.data.slug); setIsPublic(result.data.is_public); setMessage("Portfolio settings saved.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Settings could not be saved."); }
    finally { setBusyKey(""); }
  }

  async function toggle(itemType: "bug_report" | "test_case", itemId: string, featured: boolean) {
    const key = `${itemType}:${itemId}`; setBusyKey(key); setMessage(""); setError("");
    try {
      const response = await fetch("/api/portfolio/showcase", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemType, itemId, featured }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Selection could not be saved.");
      const update = itemType === "bug_report" ? setFeaturedReports : setFeaturedCases;
      update((current) => featured ? [...current, itemId] : current.filter((id) => id !== itemId));
      setMessage("Showcase selection saved.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Selection could not be saved."); }
    finally { setBusyKey(""); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(shareUrl); setMessage("Public portfolio link copied."); setError(""); }
    catch { setError("Could not copy the link. Select and copy it from the address below."); }
  }

  function candidateRows(items: Candidate[], type: "bug_report" | "test_case", selected: string[]) {
    return items.length ? items.map((item) => <article className="portfolio-select-row" key={item.id}><div><strong>{item.title}</strong><small>{applications[item.app_code] ?? item.app_code} · {item.module} · {item.detail}</small></div><button type="button" className="button button-small button-outline" disabled={busyKey === `${type}:${item.id}`} onClick={() => void toggle(type, item.id, !selected.includes(item.id))}>{busyKey === `${type}:${item.id}` ? "Saving…" : selected.includes(item.id) ? <><Check size={14} /> Featured</> : "Feature"}</button></article>) : <p className="workspace-data-note">No eligible items yet. Verified bug reports and ready test cases appear here.</p>;
  }

  return <div className="portfolio-manager"><section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">PUBLIC PORTFOLIO</p><h2>Choose your link and visibility</h2></div>{isPublic ? <Eye size={18} /> : <EyeOff size={18} />}</div><form className="portfolio-settings-form" onSubmit={saveSettings}><label className="workspace-field">Portfolio link<input value={slug} maxLength={40} pattern="[a-z0-9][a-z0-9-]{2,39}" onChange={(event) => setSlug(event.target.value.toLowerCase())} required /><small>3–40 lowercase letters, numbers, or hyphens.</small></label><label className="portfolio-visibility"><input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} /><span><strong>Make portfolio public</strong><small>Anyone with the link can view your name, selected work, and summary statistics. Your email and private report details stay hidden.</small></span></label><button className="button" disabled={busyKey === "settings"}><Save size={15} />{busyKey === "settings" ? "Saving…" : "Save portfolio settings"}</button></form>{isPublic && <div className="portfolio-share-link"><code>{shareUrl}</code><button className="button button-small button-outline" type="button" onClick={() => void copyLink()}><Copy size={14} />Copy link</button><a className="button button-small button-outline" href={`/portfolio/${slug}`} target="_blank" rel="noreferrer"><ExternalLink size={14} />Preview</a></div>}<a className="button button-outline portfolio-pdf-button" href="/api/portfolio/pdf"><Download size={15} />Download PDF summary</a>{error && <p className="workspace-form-message is-error" role="alert">{error}</p>}{message && <p className="workspace-form-message" role="status">{message}</p>}</section><section className="workspace-panel"><div className="workspace-panel-heading"><div><p className="workspace-eyebrow">SELECTED WORK</p><h2>Choose what to showcase</h2></div><span className="workspace-data-note">Up to eight items</span></div><h3 className="portfolio-list-heading">Verified bug reports</h3><div className="portfolio-select-list">{candidateRows(reports, "bug_report", featuredReports)}</div><h3 className="portfolio-list-heading">Ready test cases</h3><div className="portfolio-select-list">{candidateRows(cases, "test_case", featuredCases)}</div></section></div>;
}
