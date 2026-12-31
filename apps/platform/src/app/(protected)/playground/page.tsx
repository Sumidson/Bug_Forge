import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass, CreditCard, ShoppingBag } from "lucide-react";

export const metadata: Metadata = { title: "Practice apps" };

const apps = [
  { name: "ShopFlow", category: "E-commerce", description: "Practice product discovery, cart, and checkout testing in a fictional storefront.", href: process.env.NEXT_PUBLIC_SHOPFLOW_URL || "http://localhost:3001", icon: ShoppingBag, number: "01" },
  { name: "TripDesk", category: "Travel booking", description: "Explore search, booking, traveler details, and itinerary scenarios.", href: process.env.NEXT_PUBLIC_TRIPDESK_URL || "http://localhost:3002", icon: Compass, number: "02" },
  { name: "FinDesk", category: "Simulated finance", description: "Practice account, activity, and transfer flows with fictional data.", href: process.env.NEXT_PUBLIC_FINDESK_URL || "http://localhost:3003", icon: CreditCard, number: "03" },
];

export default function PlaygroundPage() {
  return <div className="workspace-page"><div className="workspace-page-heading"><div><p className="workspace-eyebrow">SANDBOX ENVIRONMENTS</p><h1>Practice apps</h1><p className="workspace-subtitle">Choose a product flow to explore. Each app runs independently.</p></div></div><div className="practice-app-grid">{apps.map(({ name, category, description, href, icon: Icon, number }) => <article className="practice-app-card" key={name}><div className="practice-app-top"><span className="practice-app-icon"><Icon size={21} /></span><span className="practice-app-number">{number}</span></div><p className="workspace-eyebrow">{category}</p><h2>{name}</h2><p className="practice-app-description">{description}</p><Link className="practice-app-link" href={href} target="_blank" rel="noreferrer">Open {name}<ArrowUpRight size={16} /></Link><p className="practice-app-hint">Starts on its configured local app URL.</p></article>)}</div><div className="workspace-inline-notice"><span className="workspace-safe-dot" /><p>Practice apps use fictional data and open separately. Start the app’s local development server before opening it.</p></div></div>;
}
