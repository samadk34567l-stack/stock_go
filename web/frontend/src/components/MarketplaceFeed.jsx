import React, { useState, useEffect, useMemo } from "react";
import { stockgoApi } from "../services/api";
import LotCard from "./LotCard";
import { SgIcon } from "./SgIcons";
import "./MarketplaceFeed.css";

const DEAL_MODES = [
  { id: "ALL", label: "All Deal Modes" },
  { id: "CASH", label: "Cash Liquidation" },
  { id: "BARTER", label: "100% Barter Swap" },
  { id: "HYBRID", label: "Hybrid (Cash + Stock)" },
  { id: "RING3", label: "3-Way Barter Ring" },
  { id: "SYNDICATE", label: "Committee Group-Buy" },
];

const EXPIRY_WINDOWS = [
  { id: "ALL", label: "All Expiry Windows" },
  { id: "15_30", label: "15–30 Days (Urgent Red)" },
  { id: "30_60", label: "30–60 Days (Fast Move)" },
  { id: "60_90", label: "60–90 Days (Standard)" },
  { id: "NON_EXPIRY", label: "Non-Expiry Dead-Stock" },
];

const CONDITION_GRADES = [
  { id: "ALL", label: "All Condition Grades" },
  { id: "Grade_A_Sealed", label: "Grade A (Factory Sealed)" },
  { id: "Grade_B_Minor_Box_Damage", label: "Grade B (Minor Box Dent)" },
  { id: "Monsoon_Outer_Damp", label: "Monsoon (Outer Damp)" },
];

const MANDI_HUBS = [
  { id: "", label: "All Mandis" },
  { id: "Karachi", label: "Jodia Bazaar" },
  { id: "Bolton", label: "Bolton Market" },
  { id: "Shah Alam", label: "Shah Alam" },
  { id: "Lahore", label: "Akbari Mandi" },
  { id: "Kemari", label: "Kemari Port" },
  { id: "Faisalabad", label: "SITE / Faisalabad" },
];

export default function MarketplaceFeed({
  user = null,
  globalSearch = "",
  onSwitchTab,
  onOpenLotDetail,
  onOpenBidModal,
  onOpenSyndicate,
  onOpenMunafa,
  onOpenParcha,
  onWatchLot,
  showToast,
}) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sortBy, setSortBy] = useState("urgent_first");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [dealMode, setDealMode] = useState("ALL");
  const [expiryWindow, setExpiryWindow] = useState("ALL");
  const [conditionGrade, setConditionGrade] = useState("ALL");
  const [mandiFilter, setMandiFilter] = useState("");
  const [toggles, setToggles] = useState({
    partialMoq: false,
    sampleCarton: false,
    wapsiParchi: false,
    petiFree: false,
  });

  const loadFeed = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await stockgoApi.getMarketplaceFeed({
        search: globalSearch || "",
        category: categoryFilter || "",
      });
      setListings(data.listings || []);
    } catch (err) {
      const message = err?.message || "Marketplace feed load nahi ho saki!";
      setLoadError(message);
      if (showToast) showToast(message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
  }, [globalSearch, categoryFilter]);

  const filteredListings = useMemo(() => {
    let arr = [...listings];

    if (dealMode === "BARTER" || dealMode === "HYBRID" || dealMode === "RING3") {
      arr = arr.filter((l) => Boolean(l.acceptsBarter));
    } else if (dealMode === "SYNDICATE") {
      arr = arr.filter((l) => Boolean(l.allowPartialLot) || Number(l.totalCartons || 0) >= 30);
    }

    if (expiryWindow === "15_30") {
      arr = arr.filter((l) => l.daysLeftUntilExpiry && l.daysLeftUntilExpiry <= 30);
    } else if (expiryWindow === "30_60") {
      arr = arr.filter((l) => l.daysLeftUntilExpiry && l.daysLeftUntilExpiry > 30 && l.daysLeftUntilExpiry <= 60);
    } else if (expiryWindow === "60_90") {
      arr = arr.filter((l) => l.daysLeftUntilExpiry && l.daysLeftUntilExpiry > 60 && l.daysLeftUntilExpiry <= 90);
    } else if (expiryWindow === "NON_EXPIRY") {
      arr = arr.filter((l) => !l.daysLeftUntilExpiry || l.stockType === "Dead_Stock");
    }

    if (conditionGrade !== "ALL") {
      arr = arr.filter((l) =>
        conditionGrade === "Monsoon_Outer_Damp"
          ? String(l.conditionGrade || "").toLowerCase().includes("damp") ||
            String(l.conditionGrade || "").toLowerCase().includes("grade_b")
          : l.conditionGrade === conditionGrade
      );
    }

    if (mandiFilter) {
      const q = mandiFilter.toLowerCase();
      arr = arr.filter(
        (l) =>
          String(l.city || "").toLowerCase().includes(q) ||
          String(l.area || "").toLowerCase().includes(q) ||
          String(l.title || "").toLowerCase().includes(q)
      );
    }

    if (toggles.partialMoq) {
      arr = arr.filter((l) => Boolean(l.allowPartialLot));
    }

    if (sortBy === "price_low") {
      arr.sort((a, b) => Number(a.askingClearancePrice || 0) - Number(b.askingClearancePrice || 0));
    } else if (sortBy === "discount_high") {
      arr.sort((a, b) => {
        const dA = (a.originalWholesaleValue - a.askingClearancePrice) / Math.max(1, a.originalWholesaleValue);
        const dB = (b.originalWholesaleValue - b.askingClearancePrice) / Math.max(1, b.originalWholesaleValue);
        return dB - dA;
      });
    } else if (sortBy === "urgent_first") {
      arr.sort((a, b) => (a.daysLeftUntilExpiry || 999) - (b.daysLeftUntilExpiry || 999));
    }

    return arr;
  }, [listings, dealMode, expiryWindow, conditionGrade, mandiFilter, toggles, sortBy]);

  const handleResetFilters = () => {
    setCategoryFilter("");
    setDealMode("ALL");
    setExpiryWindow("ALL");
    setConditionGrade("ALL");
    setMandiFilter("");
    setToggles({ partialMoq: false, sampleCarton: false, wapsiParchi: false, petiFree: false });
  };

  // Counts derived from the live feed response only — never hard-coded.
  const urgentCount = useMemo(
    () =>
      listings.filter(
        (l) => l.daysLeftUntilExpiry && Number(l.daysLeftUntilExpiry) <= 30
      ).length,
    [listings]
  );
  const auctionCount = useMemo(() => listings.filter((l) => l.isAuctionActive || l.isFlashAuction).length, [listings]);
  const barterCount = useMemo(() => listings.filter((l) => l.acceptsBarter).length, [listings]);
  const manifestCount = useMemo(() => listings.filter((l) => Array.isArray(l.manifestItems) && l.manifestItems.length > 0).length, [listings]);
  const discountCount = useMemo(() => listings.filter((l) => Number(l.originalWholesaleValue || 0) > Number(l.askingClearancePrice || 0)).length, [listings]);

  return (
    <>
    <section className="sg-market-command" aria-label="Marketplace command center">
      <div className="sg-market-command-copy">
        <span>Global B2B marketplace style</span>
        <h2>Verified surplus, near-expiry aur barter lots ek hi jagah.</h2>
        <p>Manifest, condition grade, expiry countdown aur seller location dekh kar bid ya barter karein. Product cash buyer seller ke paas ja kar maal dekh kar dega.</p>
      </div>
      <div className="sg-market-command-stats">
        <div><strong>{listings.length}</strong><span>Live lots</span></div>
        <div><strong>{auctionCount}</strong><span>Auctions</span></div>
        <div><strong>{barterCount}</strong><span>Barter open</span></div>
        <div><strong>{manifestCount}</strong><span>Manifest lots</span></div>
        <div><strong>{discountCount}</strong><span>Discount lots</span></div>
      </div>
      <div className="sg-market-category-chips" aria-label="Quick categories">
        {[
          { value: "", label: "All" },
          { value: "Grocery_FMCG", label: "Grocery" },
          { value: "Medical", label: "Medical" },
          { value: "Cosmetics", label: "Cosmetics" },
          { value: "Garments", label: "Garments" },
          { value: "Electronics", label: "Electronics" },
        ].map((cat) => (
          <button key={cat.label} type="button" className={categoryFilter === cat.value ? "active" : ""} onClick={() => setCategoryFilter(cat.value)}>{cat.label}</button>
        ))}
      </div>
      <div className="sg-market-trust-strip">
        <span><SgIcon name="shield" size={14} /> Verified sellers</span>
        <span><SgIcon name="box" size={14} /> Pallet manifest</span>
        <span><SgIcon name="clock" size={14} /> Expiry countdown</span>
        <span><SgIcon name="wallet" size={14} /> Cash spot par • 1% + 1% commission</span>
      </div>
    </section>
    <section className="sg-bstock-layout" id="sg-live-lots" aria-label="Live marketplace lots">
      <aside className="sg-filter-sidebar" aria-label="Marketplace filters">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <SgIcon name="filter" size={16} className="text-emerald-700" />
            <h2 className="text-sm font-extrabold text-slate-900">Mandi Filters</h2>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>

        <div className="sg-filter-section">
          <label className="sg-filter-title" htmlFor="sg-marketplace-category">Category</label>
          <select
            id="sg-marketplace-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
          >
            <option value="">All Categories</option>
            <option value="Grocery_FMCG">Grocery & FMCG</option>
            <option value="Cosmetics">Cosmetics & Care</option>
            <option value="Garments">Garments & Textile</option>
            <option value="Electronics">Electronics</option>
            <option value="Medical">Medical & Pharma</option>
          </select>
        </div>

        <fieldset className="sg-filter-section">
          <legend className="sg-filter-title">Deal Mode</legend>
          {DEAL_MODES.map((m) => (
            <label key={m.id} className="sg-filter-option">
              <input
                type="radio"
                name="dealMode"
                checked={dealMode === m.id}
                onChange={() => setDealMode(m.id)}
              />
              <span>{m.label}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className="sg-filter-section">
          <legend className="sg-filter-title">Expiry Window</legend>
          {EXPIRY_WINDOWS.map((ew) => (
            <label key={ew.id} className="sg-filter-option">
              <input
                type="radio"
                name="expiryWindow"
                checked={expiryWindow === ew.id}
                onChange={() => setExpiryWindow(ew.id)}
              />
              <span className={ew.id === "15_30" ? "text-red-600 font-bold" : ""}>
                {ew.label}
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset className="sg-filter-section">
          <legend className="sg-filter-title">Condition Grade</legend>
          {CONDITION_GRADES.map((cg) => (
            <label key={cg.id} className="sg-filter-option">
              <input
                type="radio"
                name="conditionGrade"
                checked={conditionGrade === cg.id}
                onChange={() => setConditionGrade(cg.id)}
              />
              <span>{cg.label}</span>
            </label>
          ))}
        </fieldset>

        <div className="sg-filter-section">
          <span className="sg-filter-title" id="sg-mandi-filter-label">Location / Wholesale Mandi</span>
          <div className="flex flex-wrap gap-1.5">
            {MANDI_HUBS.map((mh) => (
              <button
                key={mh.label}
                type="button"
                onClick={() => setMandiFilter(mh.id)}
                aria-pressed={mandiFilter === mh.id}
                className={`sg-mandi-chip ${mandiFilter === mh.id ? "active" : ""}`}
              >
                {mh.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sg-filter-section">
          <span className="sg-filter-title">Quick Mandi Toggles</span>
          {[
            { key: "partialMoq", label: "Partial MOQ Available" },
            { key: "sampleCarton", label: "1-Carton Sample Trial" },
            { key: "wapsiParchi", label: "Company Wapsi Parchi" },
            { key: "petiFree", label: "10+1 Peti Free Scheme" },
          ].map((tg) => (
            <label key={tg.key} className="sg-filter-option">
              <input
                type="checkbox"
                checked={toggles[tg.key]}
                onChange={(e) =>
                  setToggles((prev) => ({ ...prev, [tg.key]: e.target.checked }))
                }
              />
              <span>{tg.label}</span>
            </label>
          ))}
        </div>
      </aside>

      <div className="space-y-4">
        <div className="sg-feed-topbar">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Live B2B Wholesale Liquidation &amp; Barter Exchange
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 sg-num-bold" aria-live="polite">
                {filteredListings.length} lots shown
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Open any lot for its batch and expiry details, then bid cash or offer barter.
            </p>
            {urgentCount > 0 && (
              <button
                type="button"
                onClick={() => setExpiryWindow("15_30")}
                aria-pressed={expiryWindow === "15_30"}
                className="sg-urgent-chip"
              >
                <SgIcon name="alert" size={13} />
                <span>{urgentCount} lots expiring within 30 days — view urgent first</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label htmlFor="sg-feed-sort" className="sg-sr-only">Sort marketplace lots</label>
            <select
              id="sg-feed-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              <option value="urgent_first">Sort: Urgent Expiry First</option>
              <option value="discount_high">Sort: Highest ROI / Discount</option>
              <option value="price_low">Sort: Lowest Lot Price</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div role="status" aria-live="polite" aria-label="Loading marketplace lots" className="sg-lot-skeleton-grid">
            {[0, 1, 2].map((item) => (
              <div key={item} className="sg-skeleton" aria-hidden="true" />
            ))}
            <span className="sg-sr-only">Loading live verified wholesale lots…</span>
          </div>
        ) : loadError ? (
          <div role="alert" className="sg-state sg-state--error p-8 text-center space-y-3">
            <p className="text-base font-extrabold">Marketplace load nahi ho saka</p>
            <p className="text-xs">{loadError}</p>
            <button type="button" onClick={loadFeed} className="px-4 py-2 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer">Dobara try karein</button>
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
            <p className="text-base font-extrabold text-slate-900">
              No wholesale lots match these filters right now
            </p>
            <p className="text-xs text-slate-500">
              Reset filters ya apni dukan ka dead-stock / near-expiry lot sab se pehle post karein.
            </p>
            <div className="flex justify-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Clear All Filters
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab && onSwitchTab("post")}
                className="px-4 py-2 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
              >
                + List Your First Lot
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab && onSwitchTab("wanted")}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Post Wanted Stock Instead
              </button>
            </div>
          </div>
        ) : (
          <div className="sg-lots-grid-3">
            {filteredListings.map((lot) => (
              <LotCard
                key={lot._id}
                lot={lot}
                isOwnerView={false}
                onOpenLotDetail={onOpenLotDetail}
                onOpenBidModal={onOpenBidModal}
                onOpenSyndicate={onOpenSyndicate}
                onOpenMunafa={onOpenMunafa}
                onOpenParcha={onOpenParcha}
                onWatchLot={onWatchLot}
              />
            ))}
          </div>
        )}
      </div>
    </section>
    </>
  );
}
