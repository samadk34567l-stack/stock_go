import React from "react";
import { useLocation } from "react-router-dom";
import { SgIcon } from "./SgIcons";
import "./WorkAreaNav.css";

export const WORK_AREAS = [
  {
    id: "marketplace",
    title: "Marketplace",
    subtitle: "Buy live lots",
    items: [
      { label: "Live Marketplace", sub: "Browse dead-stock & near-expiry lots", path: "/", icon: "store" },
      { label: "Live Auctions", sub: "Bid in timed wholesale auctions", path: "/live-auctions", icon: "gavel" },
      { label: "RFQ Quotes", sub: "Buyer demand par seller quotes", path: "/big-features?tab=rfq", icon: "box" },
      { label: "Wanted Stock", sub: "Post demand, find sellers", path: "/wanted-stock", icon: "megaphone" },
      { label: "Nearby Lots", sub: "Map par qareebi lots", path: "/engagement?tab=map", icon: "store" },
      { label: "Pallet Manifest", sub: "Pallet items, quantity & condition", path: "/big-features?tab=manifest", icon: "box" },
      { label: "Auto-Bid", sub: "Max bid set karein, system bid lagaye", path: "/big-features?tab=autobid", icon: "gavel" },
      { label: "Brand Storefronts", sub: "Factory/brand shop pages", path: "/big-features?tab=storefronts", icon: "store" },
      { label: "Auction Calendar", sub: "Ending soon aur upcoming auctions", path: "/big-features?tab=calendar", icon: "gavel" },
      { label: "Lot Reels/Stories", sub: "Short photo/video lot posts", path: "/big-features?tab=reels", icon: "box" },
      { label: "Live Selling", sub: "Seller live sessions", path: "/big-features?tab=live", icon: "users" },
    ],
  },
  {
    id: "sell",
    title: "Sell & Inventory",
    subtitle: "List and manage your stock",
    items: [
      { label: "Post a Lot", sub: "List stock with batch & expiry", path: "/post-lot", icon: "plus" },
      { label: "My Godam", sub: "Your lots, price drops & boosts", path: "/my-godam", icon: "warehouse" },
      { label: "Trader Dashboard", sub: "Expiry alerts & credit score", path: "/dashboard", icon: "chart" },
    ],
  },
  {
    id: "deals",
    title: "Deals & Proposals",
    subtitle: "Negotiate and hand over",
    items: [
      { label: "Proposals & Chat", sub: "Bids, barter offers & safe chat", path: "/proposals", icon: "message" },
      { label: "Gate-Pass Handover", sub: "OTP pickup opens from a proposal", path: "/proposals", icon: "ticket" },
      { label: "Deal Tracking", sub: "Proposal se gate-pass timeline", path: "/engagement?tab=tracking", icon: "chart" },
    ],
  },
  {
    id: "wallet",
    title: "Wallet & Credit",
    subtitle: "Money, unlocks and trust",
    items: [
      { label: "Wallet & Ledger", sub: "Top-up, unlock deals, Pro plan", path: "/wallet", icon: "wallet" },
      { label: "Credit Score & ERP", sub: "Shop credit & stock health", path: "/ai-vip-factory?tab=credit_erp", icon: "shield" },
      { label: "Seller Analytics", sub: "Views, bids, conversion & munafa", path: "/engagement?tab=analytics", icon: "chart" },
      { label: "Referral Rewards", sub: "Invite shops, earn points", path: "/engagement?tab=referrals", icon: "users" },
    ],
  },
  {
    id: "mandi",
    title: "Logistics & Mandi",
    subtitle: "Mandi services and movement",
    items: [
      { label: "Seasonal Mela", sub: "Ramzan/Eid clearance events", path: "/mandi-hub?tab=mela", icon: "store" },
      { label: "Bonus Schemes", sub: "10+1 carton schemes", path: "/mandi-hub?tab=schemes", icon: "award" },
      { label: "Godam Pallets", sub: "Mixed clearance pallets", path: "/mandi-hub?tab=pallets", icon: "box" },
      { label: "Cold-Chain Vault", sub: "Chiller-verified lots", path: "/mandi-hub?tab=coldchain", icon: "shield" },
      { label: "Freight Quote", sub: "Transport + loading estimate", path: "/big-features?tab=freight", icon: "truck" },
      { label: "Port & Export", sub: "Containers & export leftovers", path: "/port-export-badges?tab=port_export", icon: "ship" },
      { label: "Damp & Weekly Stalls", sub: "Flash deals & bazar stalls", path: "/port-export-badges?tab=damp_weekly", icon: "users" },
      { label: "Badges & Samples", sub: "DRAP/halal badges, samples, replacements", path: "/port-export-badges?tab=badges_sample", icon: "award" },
      { label: "Booker, Vouch & ESG", sub: "Commissions, trust vouches, carbon ledger", path: "/port-export-badges?tab=booker_vouch_esg", icon: "handshake" },
    ],
  },
  {
    id: "sale-trust",
    title: "Sale Modes & Trust",
    subtitle: "Sale control, claims aur trust tools",
    items: [
      { label: "Sale Modes", sub: "Fixed, offer, auction, brand protection", path: "/sale-modes", icon: "shield" },
      { label: "Manifest Claims", sub: "Per-line claim, inspection farq", path: "/manifest-claims", icon: "box" },
      { label: "Buyer Watchlist", sub: "Trusted, watch aur blocked buyers", path: "/watchlist", icon: "users" },
      { label: "Donation Routes", sub: "Near-expiry stock safe route", path: "/donation-routes", icon: "handshake" },
      { label: "Photo Drafts", sub: "Photo/barcode se listing draft", path: "/photo-drafts", icon: "plus" },
      { label: "Net Terms", sub: "Trust score se Murabaha eligibility", path: "/net-terms", icon: "chart" },
    ],
  },
  {
    id: "ai",
    title: "AI & Enterprise",
    subtitle: "Smart tools for bigger traders",
    items: [
      { label: "VIP & Sniper Bot", sub: "Early access & auto-buy rules", path: "/ai-vip-factory?tab=vip_sniper", icon: "cpu" },
      { label: "AI Deal Agent", sub: "Paid digital munshi & daily plan", path: "/ai-deal-agent", icon: "chart" },
      { label: "Pro Seller Tools", sub: "Inspection, bulk, barcode, CRM", path: "/pro-features", icon: "award" },
      { label: "AI Price & Barter Ring", sub: "Price advice & 3-way barter", path: "/ai-vip-factory?tab=ai_triangle", icon: "refresh" },
      { label: "Factory Outlet & QR", sub: "Factory feed, recalls & QR verify", path: "/ai-vip-factory?tab=factory_qr", icon: "qr" },
    ],
  },
  {
    id: "admin",
    title: "Admin & Investor",
    subtitle: "StockGo control center",
    adminOnly: true,
    items: [
      { label: "Investor Report", sub: "GMV & audit overview", path: "/admin-investor?tab=investor", icon: "chart" },
      { label: "KYC Control", sub: "Shop & drug-license approvals", path: "/admin-investor?tab=kyc", icon: "shield" },
      { label: "Top-Ups & Disputes", sub: "Receipts & fraud disputes", path: "/admin-investor?tab=topups", icon: "wallet" },
      { label: "System & Arbitrage", sub: "Radar & server health", path: "/admin-investor?tab=telemetry", icon: "cpu" },
    ],
  },
];

const MOBILE_ITEMS = [
  { label: "Home", path: "/", icon: "store" },
  { label: "Sell", path: "/post-lot", icon: "plus" },
  { label: "Deals", path: "/proposals", icon: "message" },
  { label: "Wallet", path: "/wallet", icon: "wallet" },
  { label: "Mandi", path: "/mandi-hub", icon: "truck" },
];

export default function WorkAreaNav({ user, serverOnline, onNavigateRoute, onOpenQrScanner }) {
  const location = useLocation();
  const isAdmin = user?.role === "admin";
  const groups = WORK_AREAS.filter((g) => (isAdmin ? g.adminOnly : !g.adminOnly));

  const isActive = (path) => {
    const [pathname, query = ""] = path.split("?");
    if (location.pathname !== pathname && !(pathname === "/" && location.pathname === "/marketplace")) return false;
    if (!query) return true;
    return location.search === `?${query}`;
  };

  const go = (path) => {
    if (onNavigateRoute) onNavigateRoute(path);
  };

  return (
    <>
      <aside className="sg-worknav" aria-label="StockGo work areas">
        <div className="sg-worknav-status" role="status">
          <span className={`sg-worknav-dot ${serverOnline ? "online" : "offline"}`} aria-hidden="true" />
          <span>{serverOnline ? "System online" : "Connecting to system…"}</span>
        </div>
        {groups.map((group) => (
          <section key={group.id} className="sg-worknav-group" aria-labelledby={`sg-nav-${group.id}`}>
            <h2 id={`sg-nav-${group.id}`} className="sg-worknav-title">{group.title}</h2>
            <p className="sg-worknav-subtitle">{group.subtitle}</p>
            <ul className="sg-worknav-list">
              {group.items.map((item) => (
                <li key={`${group.id}-${item.label}`}>
                  <button
                    type="button"
                    onClick={() => go(item.path)}
                    aria-current={isActive(item.path) ? "page" : undefined}
                    className={`sg-worknav-link ${isActive(item.path) ? "active" : ""}`}
                  >
                    <SgIcon name={item.icon} size={16} />
                    <span className="sg-worknav-link-text">
                      <span className="sg-worknav-label">{item.label}</span>
                      <span className="sg-worknav-sub">{item.sub}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="sg-worknav-group" aria-labelledby="sg-nav-help">
          <h2 id="sg-nav-help" className="sg-worknav-title">Help & Account</h2>
          <p className="sg-worknav-subtitle">Verify and manage your shop</p>
          <ul className="sg-worknav-list">
            <li>
              <button type="button" onClick={() => go("/engagement?tab=notifications")} className="sg-worknav-link">
                <SgIcon name="bell" size={16} />
                <span className="sg-worknav-link-text">
                  <span className="sg-worknav-label">Notifications & Alerts</span>
                  <span className="sg-worknav-sub">Push, smart alerts, trust & language</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go("/big-features?tab=follow")} className="sg-worknav-link">
                <SgIcon name="users" size={16} />
                <span className="sg-worknav-link-text">
                  <span className="sg-worknav-label">Follow Shop</span>
                  <span className="sg-worknav-sub">Followed shops ke new lots</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go("/big-features?tab=saved")} className="sg-worknav-link">
                <SgIcon name="box" size={16} />
                <span className="sg-worknav-link-text">
                  <span className="sg-worknav-label">Saved Lots & Share</span>
                  <span className="sg-worknav-sub">Save karein, WhatsApp share karein</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onOpenQrScanner && onOpenQrScanner()} className="sg-worknav-link">
                <SgIcon name="qr" size={16} />
                <span className="sg-worknav-link-text">
                  <span className="sg-worknav-label">QR Scanner</span>
                  <span className="sg-worknav-sub">Verify gate-pass or batch code</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go("/auth")} aria-current={location.pathname === "/auth" ? "page" : undefined} className={`sg-worknav-link ${location.pathname === "/auth" ? "active" : ""}`}>
                <SgIcon name="user" size={16} />
                <span className="sg-worknav-link-text">
                  <span className="sg-worknav-label">{user ? "My Account" : "Login / Signup"}</span>
                  <span className="sg-worknav-sub">{user ? user.shopName || "Shop account" : "Create your shop account"}</span>
                </span>
              </button>
            </li>
          </ul>
        </section>
      </aside>

      <nav className="sg-mobile-nav" aria-label="StockGo main navigation">
        {MOBILE_ITEMS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => go(item.path)}
            aria-current={isActive(item.path) ? "page" : undefined}
            className={`sg-mobile-nav-item ${isActive(item.path) ? "active" : ""}`}
          >
            <SgIcon name={item.icon} size={18} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
