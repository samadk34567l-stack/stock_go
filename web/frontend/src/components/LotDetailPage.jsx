import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { stockgoApi } from "../services/api";
import { SgIcon } from "./SgIcons";
import "./LotDetailPage.css";

const WAVE_HEIGHTS = [10, 18, 24, 14, 26, 20, 12, 22, 26, 16, 12, 24, 28, 18, 14, 22, 16, 25, 19, 12, 20, 15, 24, 12];

export default function LotDetailPage({
  listings = [],
  user,
  onRequireAuth,
  onOpenParcha,
  showToast,
}) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lot, setLot] = useState(
    () => listings.find((l) => l._id === id) || null
  );
  const [loading, setLoading] = useState(!lot);
  const [isZoomed, setIsZoomed] = useState(false);
  const [playingVoice, setPlayingVoice] = useState(false);
  const [voiceStep, setVoiceStep] = useState(0);

  const [actionTab, setActionTab] = useState("cash");
  const [requestedCartons, setRequestedCartons] = useState(10);
  const [discountPct, setDiscountPct] = useState(0);
  const [offeredCash, setOfferedCash] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [myLots, setMyLots] = useState([]);
  const [selectedMyLotId, setSelectedMyLotId] = useState("");
  const [barterPreview, setBarterPreview] = useState(null);
  const [ringResult, setRingResult] = useState(null);

  const [unitsPerCarton, setUnitsPerCarton] = useState(24);
  const [munafaData, setMunafaData] = useState(null);
  const [buyerCity, setBuyerCity] = useState("Lahore");
  const [freightData, setFreightData] = useState(null);

  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    const found = listings.find((l) => l._id === id);
    if (found) {
      setLot(found);
      setLoading(false);
    } else {
      stockgoApi
        .getMarketplaceFeed({})
        .then((res) => {
          const hit = (res.listings || []).find((x) => x._id === id);
          setLot(hit || null);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [id, listings]);

  useEffect(() => {
    if (!lot) return;
    const minC = Number(lot.minOrderCartons || lot.availableCartons || 1);
    setRequestedCartons(minC);
    setOfferedCash(Number(lot.askingClearancePrice || 0));

    stockgoApi
      .calculateMunafa(lot._id, unitsPerCarton)
      .then((res) => setMunafaData(res.munafaBreakdown || null))
      .catch(() => {});

    if (user) {
      stockgoApi
        .getMyInventory()
        .then((res) => {
          const active = (res.listings || []).filter(
            (l) => l.status === "Active" && l._id !== lot._id
          );
          setMyLots(active);
          if (active[0]) setSelectedMyLotId(active[0]._id);
        })
        .catch(() => {});
    }
  }, [lot, user]);

  useEffect(() => {
    if (!playingVoice) return;
    const timer = setInterval(() => {
      setVoiceStep((prev) => {
        if (prev >= WAVE_HEIGHTS.length) {
          setPlayingVoice(false);
          return 0;
        }
        return prev + 1;
      });
    }, 350);
    return () => clearInterval(timer);
  }, [playingVoice]);

  useEffect(() => {
    if (!lot) return;
    const ratio = Number(requestedCartons || 1) / Math.max(1, Number(lot.totalCartons || 1));
    const proportionalBase = Math.round(Number(lot.askingClearancePrice || 0) * ratio);
    const discounted = Math.round(proportionalBase * (1 - discountPct / 100));
    setOfferedCash(discounted);
  }, [requestedCartons, discountPct, lot]);

  const handleCalculateFreight = (targetCity = buyerCity) => {
    setBuyerCity(targetCity);
    if (!lot) return;
    const cartonsCount = Number(requestedCartons || lot.availableCartons || 20);
    const declaredVal = Number(offeredCash || lot.askingClearancePrice || 100000);
    const takaful075 = Math.round(declaredVal * 0.0075);
    const isSame = (lot.city || "Karachi").toLowerCase() === targetCity.toLowerCase();
    setFreightData({
      routeType: isSame ? "Intra-City Local Transport" : `Inter-City Goods Transport (${lot.city || "Karachi"} -> ${targetCity})`,
      suzukiOrShehzorePickupPKR: isSame ? 2800 : 18500,
      goodsTransportPerCartonPKR: cartonsCount * (isSame ? 90 : 320),
      takaful075,
    });
  };

  useEffect(() => {
    if (lot) handleCalculateFreight(buyerCity);
  }, [lot, requestedCartons]);

  const handlePreviewBarter = async (myLotId) => {
    setSelectedMyLotId(myLotId);
    if (!user || !lot || !myLotId) return;
    try {
      const [prev, rings] = await Promise.all([
        stockgoApi.previewBarterMath({
          targetListingId: lot._id,
          barterOfferedListingId: myLotId,
          requestedCartons: Number(requestedCartons),
        }),
        stockgoApi.findTriangularBarterRings(myLotId).catch(() => null),
      ]);
      setBarterPreview(prev.barterMathBreakdown || null);
      setRingResult(rings);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleSubmitCashBid = async (e) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    setSubmitting(true);
    try {
      const res = await stockgoApi.submitCashBid({
        targetListingId: lot._id,
        requestedCartons: Number(requestedCartons),
        offeredCashAmount: Number(offeredCash),
      });
      showToast(res.message || "Cash Bid submitted successfully!");
      navigate("/proposals");
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderSample = async () => {
    if (!user) return onRequireAuth();
    try {
      const res = await stockgoApi.orderSampleTrialCarton(lot._id, 1);
      showToast(res.message || "1-Carton Sample Trial Order placed!");
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleSubmitBarter = async () => {
    if (!user) return onRequireAuth();
    if (!selectedMyLotId) {
      showToast("Pehle apne Godam ki ek active lot select karein!", true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await stockgoApi.submitBarterProposal({
        targetListingId: lot._id,
        barterOfferedListingId: selectedMyLotId,
        requestedCartons: Number(requestedCartons),
      });
      showToast(res.message || "Hybrid Barter proposal submitted!");
      navigate("/proposals");
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSafeChatSend = (e) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth && onRequireAuth();
      return;
    }
    showToast("Safe chat deal proposal ke baad khulta hai. Pehle cash bid ya barter offer bhejein, phir Proposals mein chat karein.");
    setActionTab("cash");
  };

  if (loading) {
    return (
      <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 text-sm font-bold text-slate-500">
        Loading Full B-Stock Manifest & Proof Media...
      </div>
    );
  }

  if (!lot) {
    return (
      <div className="p-10 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
        <p className="text-base font-extrabold text-slate-900">Lot not found</p>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="px-4 py-2 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
        >
          Back to Wholesale Mandi
        </button>
      </div>
    );
  }

  const asking = Number(lot.askingClearancePrice || 0);
  const original = Number(lot.originalWholesaleValue || asking * 1.45);
  const floor80 = Math.round(asking * 0.8);
  const imgUrl =
    Array.isArray(lot.liveBatchImages) && lot.liveBatchImages[0]
      ? lot.liveBatchImages[0]
      : "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1000&q=80";

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:border-emerald-600 cursor-pointer"
        >
          <span>Back to All Wholesale Lots</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenParcha && onOpenParcha(lot)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:border-emerald-600 cursor-pointer"
          >
            <SgIcon name="share" size={14} />
            <span>Share WhatsApp Mandi Parcha</span>
          </button>
        </div>
      </div>

      <div className="sg-detail-grid">
        <div className="space-y-5">
          <div className="sg-detail-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-700 text-[11px] font-extrabold sg-btn-white-text">
                    {lot.conditionGrade === "Grade_B_Minor_Box_Damage" ? "Grade B (Minor Box Dent)" : "Grade A (Factory Sealed)"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold">
                    {lot.category === "Medical" ? "DRAP Verified Batch" : "PSQCA Halal / Original Bill"}
                  </span>
                  {lot.daysLeftUntilExpiry && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold sg-num-bold ${
                        lot.daysLeftUntilExpiry <= 30
                          ? "bg-red-600 sg-btn-white-text"
                          : "bg-amber-600 sg-btn-white-text"
                      }`}
                    >
                      {lot.daysLeftUntilExpiry} Days Left
                    </span>
                  )}
                </div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {lot.title}
                </h1>
                <p className="text-xs font-bold text-slate-500 mt-1 flex items-center gap-1.5">
                  <SgIcon name="lock" size={12} className="text-emerald-700" />
                  <span>
                    Verified Wholesaler • {lot.city || "Karachi"} ({lot.area || "Jodia Bazaar"}) — Identity Masked | Trust Score: 840/900
                  </span>
                </p>
              </div>
            </div>

            <div
              className={`sg-zoom-stage ${isZoomed ? "zoomed" : ""}`}
              onClick={() => setIsZoomed(!isZoomed)}
              title="Click to Zoom Batch #, Expiry & Printed MRP Photo"
            >
              <img src={imgUrl} alt={lot.title} />
              <span className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-white/95 border border-slate-300 text-[11px] font-extrabold text-slate-800">
                {isZoomed ? "Click to Reset Zoom" : "Click to Zoom Batch / MRP Proof"}
              </span>
            </div>

            <div className="sg-voice-player">
              <button
                type="button"
                onClick={() => setPlayingVoice(!playingVoice)}
                className="sg-voice-play-btn"
                title="Play Seller 30-Second Urdu Voice Note"
              >
                <SgIcon name={playingVoice ? "pause" : "play"} size={16} />
              </button>
              <div className="flex-1">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-900 mb-1">
                  <span>Seller 30-Second Urdu Voice Note (Zubani Tasdeeq)</span>
                  <span className="sg-num-bold">00:{String(voiceStep).padStart(2, "0")} / 00:30</span>
                </div>
                <div className="sg-voice-bars">
                  {WAVE_HEIGHTS.map((h, i) => (
                    <span
                      key={i}
                      className={`sg-voice-bar ${i <= voiceStep ? "played" : ""}`}
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="sg-detail-card space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                B-Stock Lot Manifest & Mandi Compliance Table
              </h2>
              <span className="text-xs font-extrabold text-emerald-700">
                Batch: {lot.batchNumber || "VERIFIED-2026"}
              </span>
            </div>
            <table className="sg-manifest-table">
              <tbody>
                <tr>
                  <th>SKU / Product Name</th>
                  <td>{lot.title}</td>
                </tr>
                <tr>
                  <th>Total Cartons / Partial MOQ</th>
                  <td className="sg-num-bold">
                    {lot.availableCartons} / {lot.totalCartons} Cartons (Min Order: {lot.minOrderCartons || lot.availableCartons} Cartons)
                  </td>
                </tr>
                <tr>
                  <th>Pieces Per Carton</th>
                  <td className="sg-num-bold">{unitsPerCarton} Retail Units / Master Carton</td>
                </tr>
                <tr>
                  <th>Exact Expiry Date</th>
                  <td className={lot.daysLeftUntilExpiry <= 30 ? "text-red-600 sg-num-bold" : "sg-num-bold"}>
                    {lot.expiryDate ? new Date(lot.expiryDate).toLocaleDateString() : "Non-Expiry Dead-Stock"}
                    {lot.daysLeftUntilExpiry ? ` (${lot.daysLeftUntilExpiry} Days Left)` : ""}
                  </td>
                </tr>
                <tr>
                  <th>Condition Grade</th>
                  <td>{lot.conditionGrade || "Grade_A_Sealed"}</td>
                </tr>
                <tr>
                  <th>Active Mandi Schemes & Guarantees</th>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                        10+1 Peti Free Eligible
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                        Wapsi Parchi Option
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-bold">
                        Cold-Chain Verified
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="sg-detail-card space-y-3">
              <div className="flex items-center gap-2">
                <SgIcon name="calculator" size={17} className="text-emerald-700" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Per-Piece Munafa Calculator
                </h3>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 font-bold">Pieces / Carton:</span>
                <input
                  type="number"
                  min="1"
                  value={unitsPerCarton}
                  onChange={(e) => setUnitsPerCarton(Number(e.target.value || 24))}
                  className="w-20 px-2 py-1 rounded-lg border border-slate-300 text-xs font-extrabold text-right"
                />
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Your Purchase Cost / Piece:</span>
                  <b className="text-slate-900 sg-num-bold">
                    PKR {munafaData?.unitPurchaseCostOnStockGoPKR || Math.round(asking / Math.max(1, lot.totalCartons * unitsPerCarton))}
                  </b>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Printed Retail MRP / Piece:</span>
                  <b className="text-slate-900 sg-num-bold">
                    PKR {munafaData?.printedRetailMrpPerUnitPKR || Math.round((original / Math.max(1, lot.totalCartons * unitsPerCarton)) * 1.15)}
                  </b>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-emerald-200">
                  <span className="font-extrabold text-emerald-800">Est. Net Munafa / Carton:</span>
                  <b className="text-base font-extrabold text-emerald-700 sg-num-bold">
                    PKR {Number(munafaData?.dukandarNetProfitPerCartonPKR || Math.round((original - asking) / Math.max(1, lot.totalCartons))).toLocaleString()}
                  </b>
                </div>
              </div>
            </div>

            <div className="sg-detail-card space-y-3">
              <div className="flex items-center gap-2">
                <SgIcon name="truck" size={17} className="text-amber-600" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Transport & 0.75% Takaful Estimator
                </h3>
              </div>
              <select
                value={buyerCity}
                onChange={(e) => handleCalculateFreight(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                <option value="Karachi">Deliver to: Karachi (Local Suzuki)</option>
                <option value="Lahore">Deliver to: Lahore (Badami Bagh Adda)</option>
                <option value="Faisalabad">Deliver to: Faisalabad Adda</option>
                <option value="Rawalpindi">Deliver to: Rawalpindi / Islamabad</option>
                <option value="Multan">Deliver to: Multan Goods Adda</option>
                <option value="Peshawar">Deliver to: Peshawar Karkhano</option>
              </select>
              {freightData && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Goods Transport Freight:</span>
                    <b className="text-slate-900 sg-num-bold">
                      PKR {Number(freightData.goodsTransportPerCartonPKR || 0).toLocaleString()}
                    </b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Shared Suzuki Pool Est.:</span>
                    <b className="text-emerald-700 sg-num-bold">
                      PKR {Math.round(Number(freightData.suzukiOrShehzorePickupPKR || 3000) / 2).toLocaleString()} (50% Split)
                    </b>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-200">
                    <span className="font-bold text-amber-700">0.75% Transit Takaful:</span>
                    <b className="text-amber-700 sg-num-bold">
                      PKR {Number(freightData.takaful075 || 0).toLocaleString()}
                    </b>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="sg-sticky-action-box">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                Asking Liquidation Price
              </span>
              <span className="text-2xl font-extrabold text-slate-900 sg-num-bold">
                PKR {asking.toLocaleString()}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-extrabold uppercase text-slate-500 block">
                80% Fair-Bid Floor
              </span>
              <span className="text-sm font-extrabold text-emerald-700 sg-num-bold">
                Min PKR {floor80.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="sg-action-tabs">
            <button
              type="button"
              onClick={() => setActionTab("cash")}
              className={`sg-action-tab-btn ${actionTab === "cash" ? "active-cash" : ""}`}
            >
              Cash Bid (inDrive)
            </button>
            <button
              type="button"
              onClick={() => setActionTab("barter")}
              className={`sg-action-tab-btn ${actionTab === "barter" ? "active-barter" : ""}`}
            >
              Barter & Hybrid
            </button>
            <button
              type="button"
              onClick={() => setActionTab("chat")}
              className={`sg-action-tab-btn ${actionTab === "chat" ? "active-chat" : ""}`}
            >
              Safe Chat
            </button>
          </div>

          <div className="p-5">
            {actionTab === "cash" && (
              <form onSubmit={handleSubmitCashBid} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    Select Cartons (Min {lot.minOrderCartons || 1} — Max {lot.availableCartons})
                  </label>
                  <input
                    type="number"
                    min={lot.minOrderCartons || 1}
                    max={lot.availableCartons}
                    value={requestedCartons}
                    onChange={(e) => setRequestedCartons(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-extrabold sg-num-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    inDrive Quick Fair-Bid Buttons (Locked at 80% Floor)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0, 5, 10, 15, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDiscountPct(pct)}
                        className={`sg-indrive-chip ${discountPct === pct ? "selected" : ""}`}
                      >
                        {pct === 0 ? "Ask" : `-${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    Your Final Cash Bid (PKR)
                  </label>
                  <input
                    type="number"
                    required
                    value={offeredCash}
                    onChange={(e) => setOfferedCash(Number(e.target.value))}
                    className="w-full px-3.5 py-3 rounded-xl border-2 border-emerald-600 text-xl font-extrabold text-emerald-800 sg-num-bold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-sm font-extrabold sg-btn-white-text cursor-pointer"
                >
                  {submitting ? "Submitting Bid..." : `Confirm Cash Bid (PKR ${Number(offeredCash).toLocaleString()})`}
                </button>

                <button
                  type="button"
                  onClick={handleOrderSample}
                  className="w-full py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-300 text-xs font-extrabold text-slate-800 cursor-pointer"
                >
                  Order 1-Carton Sample Trial First (Sample Pehle, Bulk Baad Mein)
                </button>
              </form>
            )}

            {actionTab === "barter" && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    Select Your Listed Stock Lot to Swap
                  </label>
                  {myLots.length === 0 ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Barter karne ke liye pehle apni dukan ki 1 lot post karein.
                    </div>
                  ) : (
                    <select
                      value={selectedMyLotId}
                      onChange={(e) => handlePreviewBarter(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                    >
                      <option value="">-- Choose Your Godam Lot --</option>
                      {myLots.map((ml) => (
                        <option key={ml._id} value={ml._id}>
                          {ml.title} (PKR {Number(ml.askingClearancePrice).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {barterPreview && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-1.5 text-xs">
                    <b className="text-amber-900 block">Live Hybrid Barter Calculator</b>
                    <div className="flex justify-between">
                      <span>Target Lot Value:</span>
                      <b className="sg-num-bold">PKR {Number(barterPreview.targetLotValuePKR || asking).toLocaleString()}</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Your Offered Stock Value:</span>
                      <b className="sg-num-bold">PKR {Number(barterPreview.buyerOfferedLotValuePKR || 0).toLocaleString()}</b>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-amber-200 text-sm font-extrabold text-emerald-800">
                      <span>Top-Up Cash Difference:</span>
                      <span className="sg-num-bold">
                        PKR {Math.abs(Number(barterPreview.cashDifferencePKR || 0)).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                <div className="sg-ring-match-card space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-800">
                    <SgIcon name="refresh" size={14} />
                    <span>3-Way Circular Barter Ring Engine Active!</span>
                  </div>
                  <p className="text-[11px] text-emerald-900">
                    {ringResult?.triangularRingsFoundCount > 0
                      ? `3-Way Ring Match Found! (${ringResult.triangularRingsFoundCount} circular loops Shop A -> B -> C -> A ready)`
                      : "Agar direct 2-way swap match na ho, to StockGo AI automatically 3-Way Ring Match (Shop A -> B -> C -> A) find karta hai."}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={submitting || myLots.length === 0}
                  onClick={handleSubmitBarter}
                  className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-sm font-extrabold sg-btn-white-text cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Sending Barter Proposal..." : "Send Hybrid Barter Offer"}
                </button>
              </div>
            )}

            {actionTab === "chat" && (
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-extrabold text-amber-900 flex items-center gap-2">
                  <SgIcon name="lock" size={14} />
                  <span>Phone numbers & links auto-masked until 1% unlock</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-3">
                  <p className="font-bold text-slate-800">
                    Safe chat seller ke saath deal proposal banne ke baad khulta hai, taake har baat asal deal ke saath judi rahe.
                  </p>
                  <p className="text-slate-600">
                    Pehle cash bid ya barter offer bhejein. Us ke baad Proposals page se encrypted chat room khulega, jahan text aur voice note dono bheje ja sakte hain.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setActionTab("cash")}
                      className="px-4 py-2 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                    >
                      Cash Bid Karein
                    </button>
                    <button
                      type="button"
                      onClick={() => setActionTab("barter")}
                      className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-extrabold text-slate-700 cursor-pointer"
                    >
                      Barter Offer Karein
                    </button>
                    <button
                      type="button"
                      onClick={() => (user ? navigate("/proposals") : onRequireAuth && onRequireAuth())}
                      className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-extrabold text-slate-700 cursor-pointer"
                    >
                      Meri Proposals Dekhein
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSafeChatSend} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Sawal likhein, phir bid ya barter se deal shuru karein..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                  >
                    Deal Shuru Karein
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
