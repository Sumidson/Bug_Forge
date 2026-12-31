export type PracticeAppCode = "shopflow" | "tripdesk" | "findesk";

export const practiceApps = [
  {
    code: "shopflow" as const,
    name: "ShopFlow",
    domain: "E-commerce",
    version: "1.0.0",
    url: process.env.NEXT_PUBLIC_SHOPFLOW_URL || "http://localhost:3001",
    summary: "Explore product discovery, cart, coupon, checkout, and order workflows in a fictional storefront.",
    categories: ["Product search", "Cart", "Coupons", "Checkout", "Orders"],
    credentials: { email: "shopper@shopflow.test", password: "FlowDemo2026!" },
    apiRoutes: ["/api/products", "/api/products/search", "/api/cart", "/api/coupons", "/api/orders", "/api/orders/[id]/status"],
    resetRoute: "/api/sandbox/reset",
    accountRoute: "/account",
  },
  {
    code: "tripdesk" as const,
    name: "TripDesk",
    domain: "Travel booking",
    version: "1.0.0",
    url: process.env.NEXT_PUBLIC_TRIPDESK_URL || "http://localhost:3002",
    summary: "Practice flight search, fare review, passenger details, booking, and cancellation flows.",
    categories: ["Flight search", "Fare filters", "Passenger forms", "Booking", "Cancellation"],
    credentials: { email: "traveler@tripdesk.test", password: "TripDesk2026!" },
    apiRoutes: ["/api/airports", "/api/flights", "/api/flights/[id]", "/api/pricing", "/api/bookings", "/api/bookings/history", "/api/bookings/[reference]/cancel"],
    resetRoute: "/api/sandbox/reset",
    accountRoute: "/account",
  },
  {
    code: "findesk" as const,
    name: "FinDesk",
    domain: "Simulated finance",
    version: "1.0.0",
    url: process.env.NEXT_PUBLIC_FINDESK_URL || "http://localhost:3003",
    summary: "Explore fictional accounts, beneficiary management, transactions, transfers, and statements.",
    categories: ["Accounts", "Transactions", "Beneficiaries", "Transfers", "Statements"],
    credentials: { email: "learner@findesk.test", password: "LedgerDemo2026!" },
    apiRoutes: ["/api/accounts", "/api/balances", "/api/beneficiaries", "/api/transactions", "/api/transfers", "/api/statements"],
    resetRoute: "/api/sandbox/reset",
    accountRoute: "/profile",
  },
] as const;

export function getPracticeApp(code: string) {
  return practiceApps.find((app) => app.code === code);
}

export function isPracticeAppCode(value: unknown): value is PracticeAppCode {
  return value === "shopflow" || value === "tripdesk" || value === "findesk";
}
