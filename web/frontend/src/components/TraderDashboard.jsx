import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { stockgoApi } from "../services/api";
import { SgIcon } from "./SgIcons";
import "./TraderDashboard.css";

const DEFAULT_ERP_SKUS = [
  {
    title: "Tapal Danedar 95g Pouch (45 Cartons)",
    category: "Grocery_FMCG",
    cartons: 45,
    expiryDate: new Date(Date.now() + 22 * 86400000).toISOString(),
    daysLeftUntilExpiry: 22,
    wholesaleValuePKR: 180000,
    risk: "RED",
  },
  {
    title: "Panadol CF Strip Boxes (30 Cartons)",
    category: "Medical",
    cartons: 30,
    expiryDate: new Date(Date.now() + 26 * 86400000).toISOString(),
    daysLeftUntilExpiry: 26,
    wholesaleValuePKR: 145000,
    risk: "RED",
  },
  {
    title: "Peek Freans Sooper Family Pack (60 Cartons)",
    category: "Grocery_FMCG",
    cartons: 60,
    expiryDate: new Date(Date.now() + 54 * 86400000).toISOString(),
    daysLeftUntilExpiry: 54,
    wholesaleValuePKR: 210000,
    risk: "YELLOW",
  },
  {
    title: "Sunsilk Black Shine 180ml (40 Cartons)",
    category: "Cosmetics",
    cartons: 40,
    expiryDate: new Date(Date.now() + 58 * 86400000).toISOString(),
    daysLeftUntilExpiry: 58,
    wholesaleValuePKR: 165000,
    risk: "YELLOW",
  },
];

export default function TraderDashboard({ user, showToast }) {
  const navigate = useNavigate();
  const [walletBal, setWalletBal] = useState(Number(user?.walletBalance || 0));
  const [activeDealsCount, setActiveDealsCount] = useState(0);
  const [sniperRulesCount, setSniperRulesCount] = useState(0);
  const [creditScore, setCreditScore] = useState(760);
  const [creditLimit, setCreditLimit] = useState(250000);
  const [alerts, setAlerts] = useState(DEFAULT_ERP_SKUS);
  const [listingNow, setListingNow] = useState("");

  useEffect(() => {
    if (!user) return;
    Promise.all([
      stockgoApi.getMyWalletLedger().catch(() => null),
      stockgoApi.getIncomingProposals().catch(() => null),
      stockgoApi.getOutgoingProposals().catch(() => null),
      stockgoApi.getMySniperBotStatus().catch(() => null),
      stockgoApi.getB2BCreditScoreReport().catch(() => null),
    ]).then(([wal, inc, out, snip, cred]) => {
      if (wal?.walletBalance !== undefined) setWalletBal(wal.walletBalance);
      const totalDeals =
        (inc?.proposals?.length || 0) + (out?.proposals?.length || 0);
      setActiveDealsCount(totalDeals);
      setSniperRulesCount(snip?.activeSniperRules?.length || 0);
      if (cred?.creditProfile) {
        setCreditScore(cred.creditProfile.creditScore || 760);
        setCreditLimit(cred.creditProfile.estimatedTradeCreditLimitPKR || 250000);
      }
    });
  }, [user]);

  const handleOneClickListSku = async (sku) => {
    setListingNow(sku.title);
    try {
      const res = await stockgoApi.scanStoreErpInventoryHealth([sku], true);
      showToast(
        res.message || `"${sku.title}" 1-Click mein StockGo Mandi par list ho gaya!`
      );
      setAlerts((prev) => prev.filter((item) => item.title !== sku.title));
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setListingNow("");
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Verified B2B Trader Command Dashboard
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {user?.shopName || "Your Wholesale Shop"} — Overview & Expiry Alerts
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate("/my-godam")}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-slate-800 cursor-pointer"
          >
            Mera Godam Inventory
          </button>
          <button
            type="button"
            onClick={() => navigate("/ai-vip-factory")}
            className="px-4 py-2 rounded-xl bg-amber-600 text-xs font-extrabold sg-btn-white-text cursor-pointer"
          >
            Configure 24/7 Sniper Bot
          </button>
          <button
            type="button"
            onClick={() => navigate("/post-lot")}
            className="px-4 py-2 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
          >
            + Post New Lot
          </button>
        </div>
      </div>

      <div className="sg-td-kpi-grid">
        <div className="sg-td-kpi-card">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Prepaid Wallet Balance</span>
            <SgIcon name="wallet" size={18} className="text-emerald-700" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 sg-num-bold">
            PKR {Number(walletBal).toLocaleString()}
          </div>
          <button
            type="button"
            onClick={() => navigate("/wallet")}
            className="text-left text-xs font-extrabold text-emerald-700 hover:underline cursor-pointer"
          >
            + Add Funds (Luhn Card / Raast) →
          </button>
        </div>

        <div className="sg-td-kpi-card">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>Active Deals & Gate-Passes</span>
            <SgIcon name="ticket" size={18} className="text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 sg-num-bold">
            {activeDealsCount} Active Deals
          </div>
          <button
            type="button"
            onClick={() => navigate("/proposals")}
            className="text-left text-xs font-extrabold text-amber-700 hover:underline cursor-pointer"
          >
            Open 48h Gate-Passes & Bids →
          </button>
        </div>

        <div className="sg-td-kpi-card">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>24/7 AI Sniper Bot Rules</span>
            <SgIcon name="cpu" size={18} className="text-slate-700" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 sg-num-bold">
            {sniperRulesCount} Active Rules
          </div>
          <button
            type="button"
            onClick={() => navigate("/ai-vip-factory")}
            className="text-left text-xs font-extrabold text-emerald-700 hover:underline cursor-pointer"
          >
            Manage Auto-Buy Rules →
          </button>
        </div>

        <div className="sg-td-kpi-card">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>B2B Credit Score (300–900)</span>
            <SgIcon name="award" size={18} className="text-emerald-700" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 sg-num-bold">
            {creditScore} / 900
          </div>
          <span className="text-xs font-bold text-slate-500 sg-num-bold">
            Halal Murabaha Limit: PKR {Number(creditLimit).toLocaleString()}
          </span>
        </div>
      </div>

      <div className="sg-td-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Preventive Expiry Alerts (Red 30-Day & Yellow 60-Day Store Scanner)
            </h2>
            <p className="text-xs text-slate-500">
              Expire hone se pehle 1-click mein apna ruka hua maal StockGo Wholesale Mandi par liquidation ke liye list karein.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-extrabold sg-num-bold">
            {alerts.length} SKUs Need Action
          </span>
        </div>

        <div className="space-y-3">
          {alerts.map((sku) => {
            const isRed = sku.risk === "RED";
            return (
              <div
                key={sku.title}
                className={isRed ? "sg-expiry-row-red" : "sg-expiry-row-yellow"}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold sg-num-bold ${
                        isRed
                          ? "bg-red-600 sg-btn-white-text"
                          : "bg-amber-600 sg-btn-white-text"
                      }`}
                    >
                      {isRed ? `CRITICAL: ${sku.daysLeftUntilExpiry} Days Left` : `SLOW MOVER: ${sku.daysLeftUntilExpiry} Days Left`}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {sku.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                    {sku.title}
                  </h3>
                  <span className="text-xs font-semibold text-slate-600 sg-num-bold">
                    Wholesale Value: PKR {sku.wholesaleValuePKR.toLocaleString()} • Suggested Clearance: PKR {Math.round(sku.wholesaleValuePKR * 0.58).toLocaleString()}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={listingNow === sku.title}
                  onClick={() => handleOneClickListSku(sku)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-extrabold sg-btn-white-text cursor-pointer shrink-0"
                >
                  {listingNow === sku.title
                    ? "Listing on StockGo..."
                    : "1-Click List on StockGo"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
