import React from "react";
import { SgIcon } from "./SgIcons";
import "./RoleHome.css";

const ROLE_META = {
  verified_shopkeeper: {
    label: "Verified Shopkeeper",
    title: "Shopkeeper Dashboard",
    subtitle: "Apna stock post karein, offers dekhein aur safe handover karein.",
    tasks: ["Expiry qareeb wale lots check karein", "Naye proposals ka jawab dein", "Wallet balance aur gate-pass status dekhein"],
  },
  pending_user: {
    label: "Shopkeeper — KYC Pending",
    title: "Shopkeeper Account",
    subtitle: "KYC approve hote hi full shopkeeper tools khul jayenge.",
    tasks: ["KYC documents complete rakhein", "Shop category aur address verify karein", "Approval ke baad pehla lot post karein"],
  },
  bulk_liquidator: {
    label: "Wholesaler / Bulk Liquidator",
    title: "Liquidator Dashboard",
    subtitle: "Bulk lots, auctions aur clearance deals par tez action lein.",
    tasks: ["Auction ending lots check karein", "Bulk clearance offers compare karein", "Gate-pass handover complete karein"],
  },
  corporate_brand_factory: {
    label: "Factory / Brand Outlet",
    title: "Factory Dashboard",
    subtitle: "Factory leftover, batch QR aur brand outlet stock manage karein.",
    tasks: ["Batch expiry aur QR status check karein", "Factory outlet lots update karein", "Distributor proposals review karein"],
  },
};

function getRoleMeta(role) {
  return ROLE_META[role] || ROLE_META.verified_shopkeeper;
}

export default function RoleHome({ user }) {
  const meta = getRoleMeta(user?.role);

  return (
    <section className="sg-role-home" aria-labelledby="sg-role-home-title">
      <div className="sg-role-hero">
        <div className="sg-role-copy">
          <span className="sg-role-badge">{meta.label}</span>
          <h1 id="sg-role-home-title">{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>
        <div className="sg-role-stats" aria-label="Account summary">
          <div>
            <span>KYC Status</span>
            <strong>{user?.kycStatus || "Approved"}</strong>
          </div>
          <div>
            <span>Wallet Balance</span>
            <strong>PKR {Number(user?.walletBalance || 0).toLocaleString()}</strong>
          </div>
          <div>
            <span>Shop Category</span>
            <strong>{user?.shopCategory || "General"}</strong>
          </div>
        </div>
      </div>

      <div className="sg-role-market-strip" aria-label="Marketplace model">
        <span>Manifest lots</span>
        <span>Auction calendar</span>
        <span>RFQ quotes</span>
        <span>Cash spot par</span>
        <span>Wallet commission 1% + 1%</span>
      </div>

      <div className="sg-role-tasks">
        <h2>Aaj ke important kaam</h2>
        <ul>
          {meta.tasks.map((task) => (
            <li key={task}><SgIcon name="check" size={15} /> {task}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
