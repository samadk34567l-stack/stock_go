import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import "./CashBidAndBarterModal.css";

export default function CashBidAndBarterModal({
  lot,
  onClose,
  onSuccess,
  showToast,
}) {
  const [tab, setTab] = useState("cash");
  const [requestedCartons, setRequestedCartons] = useState(
    lot.allowPartialLot ? lot.minOrderCartons || 1 : lot.availableCartons
  );
  const [submitting, setSubmitting] = useState(false);

  const ratio = requestedCartons / Math.max(1, lot.totalCartons);
  const proportionalAsking = Math.round(lot.askingClearancePrice * ratio);
  const proportionalFloor = Math.round(proportionalAsking * 0.8);
  const proportionalOriginal = Math.round(lot.originalWholesaleValue * ratio);

  const [offeredCash, setOfferedCash] = useState(proportionalAsking);

  const [myLots, setMyLots] = useState([]);
  const [selectedBarterLotId, setSelectedBarterLotId] = useState("");
  const [barterPreview, setBarterPreview] = useState(null);

  useEffect(() => {
    setOfferedCash(Math.round(lot.askingClearancePrice * (requestedCartons / Math.max(1, lot.totalCartons))));
  }, [requestedCartons, lot]);

  useEffect(() => {
    if (tab === "barter") {
      stockgoApi
        .getMyInventory()
        .then((res) => {
          const active = (res.listings || []).filter(
            (l) => l.status === "Active" && l._id !== lot._id
          );
          setMyLots(active);
          if (active[0]) setSelectedBarterLotId(active[0]._id);
        })
        .catch(() => {});
    }
  }, [tab, lot._id]);

  useEffect(() => {
    if (tab === "barter" && selectedBarterLotId) {
      stockgoApi
        .previewBarterMath({
          targetListingId: lot._id,
          barterOfferedListingId: selectedBarterLotId,
          requestedCartons,
        })
        .then((res) => setBarterPreview(res))
        .catch(() => setBarterPreview(null));
    }
  }, [tab, selectedBarterLotId, requestedCartons, lot._id]);

  const quickBids = [
    { label: "100% Asking", amount: proportionalAsking },
    { label: "-5% Bid", amount: Math.round(proportionalAsking * 0.95) },
    { label: "-10% Bid", amount: Math.round(proportionalAsking * 0.9) },
    { label: "-15% Bid", amount: Math.round(proportionalAsking * 0.85) },
    { label: "-20% Floor Lock", amount: proportionalFloor },
  ];

  const estimatedBuyerProfit = Math.max(0, proportionalOriginal - Number(offeredCash || 0));

  const handleCashBidSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await stockgoApi.submitCashBid({
        targetListingId: lot._id,
        requestedCartons: Number(requestedCartons),
        offeredCashAmount: Number(offeredCash),
      });
      showToast(` ${res.message}`);
      onSuccess();
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBarterSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBarterLotId) {
      showToast("Barter ke liye pehle apni ek Active Lot select karein!", true);
      return;
    }
    setSubmitting(true);
    try {
      const res = await stockgoApi.submitBarterProposal({
        targetListingId: lot._id,
        barterOfferedListingId: selectedBarterLotId,
        requestedCartons: Number(requestedCartons),
      });
      showToast(` ${res.message}`);
      onSuccess();
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
      <div className="max-w-xl w-full rounded-3xl bg-slate-900 border border-slate-700 sg-bid-modal-card p-6 space-y-5">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"> inDrive-Style Wholesale Negotiation
            </span>
            <h3 className="text-lg font-extrabold text-white mt-1.5"> {lot.title}
            </h3>
            <p className="text-xs text-slate-400"> Available: {lot.availableCartons} Cartons • Batch: {lot.batchNumber}
            </p>
          </div>
          <button
            type="button" onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-bold cursor-pointer"
          >
            
          </button>
        </div>

        <div className="grid grid-cols-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 gap-1.5">
          <button
            type="button" onClick={() => setTab("cash")}
            className={
              tab === "cash"
                ? "py-2.5 px-3 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 shadow cursor-pointer"
                : "py-2.5 px-3 rounded-xl text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            }
          > Naqad Cash Bid Lagayein
          </button>
          <button
            type="button" onClick={() => setTab("barter")}
            disabled={!lot.acceptsBarter}
            className={
              tab === "barter"
                ? "py-2.5 px-3 rounded-xl text-xs font-extrabold bg-purple-500 text-white shadow cursor-pointer"
                : "py-2.5 px-3 rounded-xl text-xs font-bold text-slate-300 hover:text-white cursor-pointer disabled:opacity-40"
            }
          > Smart Barter Swap
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-300"> Kitne Cartons Chahiye?{" "}
              {lot.allowPartialLot
                ? `(MOQ: ${lot.minOrderCartons} se ${lot.availableCartons})`
                : `(Full Lot Only: ${lot.availableCartons})`}
            </label>
            <input
              type="number" min={lot.allowPartialLot ? lot.minOrderCartons : lot.availableCartons}
              max={lot.availableCartons}
              disabled={!lot.allowPartialLot}
              value={requestedCartons}
              onChange={(e) => setRequestedCartons(Number(e.target.value))}
              className="w-24 px-3 py-1.5 rounded-xl bg-slate-900 border border-emerald-500/40 text-sm font-extrabold text-emerald-400 text-center"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span> Asking Price ({requestedCartons} ctns):{" "}
              <b className="text-white">PKR {proportionalAsking.toLocaleString()}</b>
            </span>
            <span> 80% Fair Floor Lock:{" "}
              <b className="text-amber-400">PKR {proportionalFloor.toLocaleString()}</b>
            </span>
          </div>
        </div> {tab === "cash" ? (
          <form onSubmit={handleCashBidSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"> Quick Bid Buttons (inDrive 80% Fair-Price Guard)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2"> {quickBids.map((qb) => (
                  <button
                    key={qb.label}
                    type="button" onClick={() => setOfferedCash(qb.amount)}
                    className={`sg-quick-bid-chip p-2 rounded-xl border text-center cursor-pointer ${
                      Number(offeredCash) === qb.amount
                        ? "bg-emerald-500/20 border-emerald-400 text-emerald-300 font-extrabold"
                        : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    <span className="block text-[10px] opacity-80">{qb.label}</span>
                    <span className="text-xs font-extrabold"> {qb.amount.toLocaleString()}
                    </span>
                  </button> ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Aap Ki Offered Cash Boli (PKR) *
              </label>
              <input
                type="number"required
                min={proportionalFloor}
                value={offeredCash}
                onChange={(e) => setOfferedCash(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-lg font-extrabold text-emerald-400 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-300 block"> Asli Wholesale Value ({requestedCartons} ctns)
                </span>
                <b className="text-sm text-white"> PKR {proportionalOriginal.toLocaleString()}
                </b>
              </div>
              <div className="text-right">
                <span className="text-emerald-300 font-bold block"> Aap Ki Dukan Ki Sidhi Bachat
                </span>
                <b className="text-base font-extrabold text-emerald-400"> PKR {estimatedBuyerProfit.toLocaleString()}
                </b>
              </div>
            </div>

            <button
              type="submit" disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm shadow-lg cursor-pointer"
            > {submitting
                ? "Sending Cash Bid to Seller..."
                : ` PKR ${Number(offeredCash || 0).toLocaleString()} Ki Cash Bid Bhejein →`}
            </button>
          </form> ) : (
          <form onSubmit={handleBarterSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Badle Mein Dene Ke Liye Apne Godam Ki Active Lot Chunein *
              </label> {myLots.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300"> Barter Swap karne ke liye pehle aap ke apne Godam mein kam az kam 1 Active Lot honi chahiye!
                </div> ) : (
                <select
                  value={selectedBarterLotId}
                  onChange={(e) => setSelectedBarterLotId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                > {myLots.map((ml) => (
                    <option key={ml._id} value={ml._id}> {ml.title} ({ml.availableCartons} Cartons • Asking PKR{" "}
                      {ml.askingClearancePrice.toLocaleString()})
                    </option> ))}
                </select> )}
            </div> {barterPreview && barterPreview.barterPreview && (
              <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-300">Saamne Wale Maal Ki Value:</span>
                  <b className="text-white"> PKR{" "}
                    {Number(
                      barterPreview.barterPreview.targetLotValue || 0
                    ).toLocaleString()}
                  </b>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Aap Ke Maal Ki Value:</span>
                  <b className="text-white"> PKR{" "}
                    {Number(
                      barterPreview.barterPreview.buyerLotValue || 0
                    ).toLocaleString()}
                  </b>
                </div>
                <div className="pt-2 border-t border-purple-500/20 font-bold text-purple-200"> {barterPreview.barterPreview.summary}
                </div>
              </div> )}

            <button
              type="submit" disabled={submitting || myLots.length === 0}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-extrabold text-sm shadow-lg cursor-pointer disabled:opacity-40"
            > {submitting
                ? "Sending Smart Barter Proposal..."
                : "Smart Barter Swap Offer Bhejein →"}
            </button>
          </form> )}
      </div>
    </div> );
}
