import React from "react";
import { SgIcon } from "./SgIcons";
import "./LotCard.css";

export default function LotCard({
  lot,
  isOwnerView = false,
  onOpenLotDetail,
  onOpenBidModal,
  onOpenSyndicate,
  onStartAuction,
  onOpenMunafa,
  onOpenParcha,
  onWatchLot,
  onSlashPrice,
}) {
  const asking = Number(lot.askingClearancePrice || 0);
  const original = Number(lot.originalWholesaleValue || Math.max(asking * 1.4, 1));
  const totalCartons = Math.max(1, Number(lot.totalCartons || 1));
  const availCartons = Number(lot.availableCartons ?? totalCartons);
  const minMoq = Number(lot.minOrderCartons || Math.min(25, availCartons));

  const roiPct = Math.max(
    8,
    Math.round(((original - asking) / Math.max(1, asking)) * 100)
  );
  const perCartonCost = Math.round(asking / totalCartons);
  const unitsPerCtn = 24;
  const estPerPieceProfit = Math.max(
    5,
    Math.round(((original - asking) / (totalCartons * unitsPerCtn)) * 1.15)
  );

  const daysLeft = lot.daysLeftUntilExpiry ? Number(lot.daysLeftUntilExpiry) : null;
  const isUrgentRed = daysLeft !== null && daysLeft <= 30;
  const isLiveAuction = Boolean(lot.isAuctionActive);

  const imgUrl =
    Array.isArray(lot.liveBatchImages) && lot.liveBatchImages[0]
      ? lot.liveBatchImages[0]
      : "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80";

  const gradeShort =
    lot.conditionGrade === "Grade_B_Minor_Box_Damage"
      ? "Grade B"
      : lot.conditionGrade === "Grade_A_Sealed"
      ? "Grade A"
      : "Grade A";

  const trustScore =
    lot.maskedSellerInfo?.trustScore != null
      ? Number(lot.maskedSellerInfo.trustScore)
      : null;
  const cityLabel = lot.city || "Karachi";

  const showSyndicateProgress = totalCartons >= 50 && lot.allowPartialLot;
  const filledCartons =
    lot.syndicateFilledCartons != null
      ? Math.min(totalCartons, Math.max(0, Number(lot.syndicateFilledCartons)))
      : null;
  const fillPct =
    filledCartons != null ? Math.round((filledCartons / totalCartons) * 100) : null;

  const handleCardOpen = () => {
    if (onOpenLotDetail) onOpenLotDetail(lot);
  };

  return (
    <article className="sg-lot-card">
      <div>
        <button type="button" aria-label={`Open lot details for ${lot.title || "this lot"}`} className="sg-lot-open-button sg-lot-img-wrap" onClick={handleCardOpen}>
          <img src={imgUrl} alt={lot.title || "Wholesale lot"} loading="lazy" className="sg-lot-card-image" />

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className="sg-badge-grade">{gradeShort}</span>
            <span className="sg-badge-drap">
              <SgIcon name="shield" size={11} />
              <span>{lot.category === "Medical" ? "DRAP" : "Halal / KYC"}</span>
            </span>
          </div>

          <div className="absolute top-2.5 right-2.5">
            {isLiveAuction ? (
              <span className="sg-pill-timer-amber sg-num-bold">
                <SgIcon name="clock" size={11} />
                <span>Live Auction</span>
              </span>
            ) : isUrgentRed ? (
              <span className="sg-pill-expiry-red sg-num-bold">
                <SgIcon name="alert" size={11} />
                <span>{daysLeft} Days Left</span>
              </span>
            ) : daysLeft !== null ? (
              <span className="sg-pill-timer-amber sg-num-bold">
                <SgIcon name="clock" size={11} />
                <span>{daysLeft} Days Left</span>
              </span>
            ) : (
              <span className="sg-badge-grade">Non-Expiry Stock</span>
            )}
          </div>
        </button>

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-slate-600 truncate">
              <SgIcon name="lock" size={11} className="text-emerald-700" />
              <span>Verified Wholesaler • {cityLabel} (Masked)</span>
            </span>
            {trustScore != null ? (
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold sg-num-bold shrink-0">
                {trustScore}/900
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold shrink-0">
                KYC Verified
              </span>
            )}
          </div>

          <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug line-clamp-2">
            <button type="button" onClick={handleCardOpen} className="sg-lot-title-button hover:text-emerald-700">
              {lot.title}
            </button>
          </h3>

          <div className="sg-lot-global-meta">
            <span>{Array.isArray(lot.manifestItems) && lot.manifestItems.length ? "Manifest available" : lot.palletType || "Pallet / carton lot"}</span>
            <span>{lot.acceptsBarter ? "Barter open" : "Cash deal"}</span>
            <span>Cash spot par</span>
          </div>

          <div className="sg-bstock-price-box">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  {isLiveAuction ? "Current Bid" : "Asking Price"}
                </span>
                <span className="text-lg font-extrabold text-slate-900 sg-num-bold block leading-tight mt-0.5">
                  PKR {asking.toLocaleString()}
                </span>
                <span className="text-[10px] font-semibold text-slate-500">
                  PKR {perCartonCost.toLocaleString()}/ctn
                </span>
              </div>
              <div className="text-right border-l border-slate-200 pl-2">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Printed MRP Value
                </span>
                <span className="text-base font-extrabold text-slate-500 line-through sg-num-bold block leading-tight mt-0.5">
                  PKR {original.toLocaleString()}
                </span>
                <span className="text-[10px] font-bold text-amber-600">
                  80% Floor Protected
                </span>
              </div>
            </div>

            <div className="sg-munafa-strip">
              <span>Est. Munafa: PKR {estPerPieceProfit}/piece</span>
              <span className="sg-num-bold">+{roiPct}% ROI</span>
            </div>
          </div>

          <div className="text-xs">
            {showSyndicateProgress ? (
              <button
                type="button"
                onClick={() => onOpenSyndicate && onOpenSyndicate(lot)}
                aria-label={`Join committee group-buy for ${lot.title || "this lot"}`}
                className="sg-syndicate-button"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                  <span>Committee Group-Buy Open</span>
                  <span className="text-emerald-700 sg-num-bold">
                    {filledCartons != null
                      ? `${filledCartons}/${totalCartons} Cartons Filled`
                      : `${totalCartons} Cartons — Partial MOQ`}
                  </span>
                </div>
                {fillPct != null && (
                  <div className="sg-pool-progress-track" role="progressbar" aria-label="Syndicate cartons filled" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fillPct}>
                    <div
                      className="sg-pool-progress-fill"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                )}
              </button>
            ) : (
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                <span className="sg-num-bold">
                  {availCartons} Cartons (Min {minMoq} Partial MOQ)
                </span>
                <span className="text-emerald-700">Batch: {lot.batchNumber || "VERIFIED"}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pb-4 pt-1">
        {isOwnerView ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSlashPrice && onSlashPrice(lot._id)}
              className="py-2 px-3 rounded-lg bg-red-50 border border-red-200 text-red-700 font-extrabold text-xs cursor-pointer"
            >
              -10% Price Drop
            </button>
            <button
              type="button"
              onClick={() => onStartAuction && onStartAuction(lot._id)}
              className="py-2 px-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 font-extrabold text-xs cursor-pointer"
            >
              Start 6h Neelami
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenBidModal && onOpenBidModal(lot)}
              className="sg-btn-bid-green flex-1"
            >
              <span>Place Bid</span>
            </button>
            <button
              type="button"
              onClick={handleCardOpen}
              className="sg-btn-barter-amber flex-1"
            >
              <SgIcon name="refresh" size={13} />
              <span>Offer Barter</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenParcha && onOpenParcha(lot)}
              title="Share WhatsApp Mandi Parchi"
              aria-label="Share WhatsApp mandi parchi"
              className="sg-btn-parcha-icon"
            >
              <SgIcon name="share" size={15} />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
