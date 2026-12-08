import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import { SgIcon } from "./SgIcons";
import "./GatePassAndHandoverModal.css";

function BoardingPassQrSvg({ code = "SG-GP-2026" }) {
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" fill="none" aria-label={code}>
      <rect width="112" height="112" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
      <rect x="10" y="10" width="26" height="26" rx="3" stroke="#0F172A" strokeWidth="4" />
      <rect x="17" y="17" width="12" height="12" fill="#047857" />
      <rect x="76" y="10" width="26" height="26" rx="3" stroke="#0F172A" strokeWidth="4" />
      <rect x="83" y="17" width="12" height="12" fill="#047857" />
      <rect x="10" y="76" width="26" height="26" rx="3" stroke="#0F172A" strokeWidth="4" />
      <rect x="17" y="83" width="12" height="12" fill="#047857" />
      <rect x="44" y="12" width="8" height="8" fill="#0F172A" />
      <rect x="58" y="12" width="10" height="8" fill="#0F172A" />
      <rect x="44" y="28" width="24" height="8" fill="#0F172A" />
      <rect x="12" y="46" width="14" height="8" fill="#0F172A" />
      <rect x="34" y="46" width="18" height="18" fill="#047857" />
      <rect x="58" y="46" width="12" height="12" fill="#0F172A" />
      <rect x="78" y="46" width="22" height="10" fill="#0F172A" />
      <rect x="12" y="60" width="16" height="8" fill="#0F172A" />
      <rect x="78" y="62" width="10" height="10" fill="#0F172A" />
      <rect x="92" y="62" width="8" height="22" fill="#0F172A" />
      <rect x="44" y="72" width="12" height="12" fill="#0F172A" />
      <rect x="62" y="72" width="22" height="10" fill="#047857" />
      <rect x="44" y="90" width="24" height="10" fill="#0F172A" />
      <rect x="74" y="90" width="26" height="10" fill="#0F172A" />
    </svg>
  );
}

export default function GatePassAndHandoverModal({
  proposalId,
  onClose,
  onUpdated,
  showToast,
}) {
  const [gp, setGp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeAction, setActiveAction] = useState("otp");

  const [buyerOtpInput, setBuyerOtpInput] = useState("");
  const [buyerInspectedGoods, setBuyerInspectedGoods] = useState(false);
  const [cashPaidInPerson, setCashPaidInPerson] = useState(false);
  const [sellerBarterOtpInput, setSellerBarterOtpInput] = useState("");
  const [verifying, setVerifying] = useState(false);

  const [damagedCartons, setDamagedCartons] = useState(3);
  const [chhootAmount, setChhootAmount] = useState(2500);
  const [rejectionReason, setRejectionReason] = useState("");
  const [gpsLocation, setGpsLocation] = useState("24.8532° N, 67.0011° E (Godam Gate GPS Verified)");

  const [partialCartons, setPartialCartons] = useState(10);
  const [vehiclePlate, setVehiclePlate] = useState("KHI-786");
  const [partialTrips, setPartialTrips] = useState([]);


  const [takafulValue, setTakafulValue] = useState(250000);
  const [bazaarZone, setBazaarZone] = useState("Jodia Bazaar (Karachi)");
  const [ratingStars, setRatingStars] = useState(5);
  const [reviewComment, setReviewComment] = useState(
    "A1 Sealed Cartons & Barwaqt Godam Handover!"
  );
  const [taxCertificate, setTaxCertificate] = useState(null);

  const loadGatePass = async () => {
    setLoading(true);
    try {
      const [res, tripsRes] = await Promise.all([
        stockgoApi.getPrintableGatePass(proposalId),
        stockgoApi.getGatePassPickupTrips(proposalId).catch(() => ({ data: null })),
      ]);
      setGp(res.printableGatePass);
      if (tripsRes?.data?.trips) setPartialTrips(tripsRes.data.trips);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGatePass();
  }, [proposalId]);

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setVerifying(true);
    try {
      const res = await stockgoApi.verifyHandoverOTP(proposalId, {
        buyerOtp: buyerOtpInput.trim(),
        buyerInspectedGoods,
        cashPaidInPerson,
        barterExchangeConfirmed: buyerInspectedGoods,
        sellerBarterOtp: sellerBarterOtpInput.trim(),
      });
      showToast(res.message);
      loadGatePass();
      if (onUpdated) onUpdated();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setVerifying(false);
    }
  };

  const handleRequestSpotChhoot = async () => {
    try {
      const res = await stockgoApi.requestSpotDamageChhoot(proposalId, {
        damagedCartonsCount: Number(damagedCartons),
        requestedChhootPKR: Number(chhootAmount),
      });
      showToast(res.message);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleApproveSpotChhoot = async () => {
    try {
      const res = await stockgoApi.approveSpotDamageChhoot(proposalId);
      showToast(res.message);
      loadGatePass();
      if (onUpdated) onUpdated();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleSpotReject = async () => {
    if (!rejectionReason.trim()) {
      showToast("Spot Reject ke liye kharab maal ki wajah likhna zaroori hai!", true);
      return;
    }
    try {
      const res = await stockgoApi.reportSpotDefectAndRefund(proposalId, {
        rejectionReason: `${rejectionReason.trim()} | GPS: ${gpsLocation}`,
      });
      showToast(res.message);
      loadGatePass();
      if (onUpdated) onUpdated();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleRecordPartialTrip = async () => {
    try {
      const res = await stockgoApi.recordPartialCartonPickupTrip(proposalId, {
        cartonsPickedThisTrip: Number(partialCartons),
        loaderVehicleNumber: vehiclePlate,
      });
      showToast(res.message || "Partial Kist-Waar Pickup Trip Recorded!");
      loadGatePass();
    } catch (err) {
      showToast(err.message, true);
    }
  };


  const handleActivateTakaful = async () => {
    try {
      const res = await stockgoApi.activateTransitTakafulCover(proposalId, {
        declaredStockValuePkr: Number(takafulValue),
        routeDescription: bazaarZone,
      });
      showToast(res.message || "0.75% Maal-Hifazat Transit Takaful Activated!");
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleConfigureBazaarWindow = async () => {
    try {
      const res = await stockgoApi.configureBazaarPickupWindow(proposalId, {
        bazaarZone,
        pickupMode: "Daytime Hath-Thela / Night Truck Entry (11 PM - 6 AM)",
        estimatedHathThelaTrips: 3,
      });
      showToast(res.message || "Tang-Gali Hath-Thela & Night Truck Window Set!");
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleRateDeal = async () => {
    try {
      const res = await stockgoApi.rateCompletedDeal(proposalId, {
        stars: Number(ratingStars),
        reviewNote: reviewComment,
      });
      showToast(res.message || "5-Star Mandi Reputation Rating Saved!");
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleGenerateTaxCert = async () => {
    try {
      const res = await stockgoApi.getLiquidationTaxCertificate(proposalId);
      setTaxCertificate(res.certificate || res.data || res);
      showToast("Official SHA-256 FBR Tax Write-Off Certificate Generated!");
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
      <div className="sg-boarding-pass max-w-3xl w-full overflow-hidden">
        <div className="sg-bp-header">
          <div>
            <div className="flex items-center gap-2">
              <SgIcon name="ticket" size={18} />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                StockGo 48-Hour Official Digital Gate-Pass
              </span>
              {gp && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-white/20 sg-num-bold">
                  {gp.gatePassCode}
                </span>
              )}
            </div>
            <h3 className="text-lg font-extrabold mt-1">
              {gp?.targetStockLot?.title || "Unlocked Wholesale Gate-Pass"}
            </h3>
          </div>
          <div className="flex items-center gap-3">
            {gp && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-500 text-xs font-extrabold sg-num-bold">
                {gp.hoursRemaining}h Countdown Active
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <SgIcon name="x" size={16} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {loading || !gp ? (
            <div className="py-12 text-center text-slate-500 text-xs font-bold">
              Loading Boarding-Pass Gate-Pass & Unlocked Godam Contacts...
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4 sg-bp-qr-card">
                  <BoardingPassQrSvg code={gp.gatePassCode} />
                  <span className="text-xs font-extrabold text-slate-900 font-mono">
                    {gp.gatePassCode}
                  </span>
                  <div className="px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-center w-full">
                    <span className="text-[10px] font-bold text-slate-500 block">
                      YOUR SECRET 4-DIGIT OTP
                    </span>
                    <b className="text-xl font-extrabold tracking-widest text-emerald-700 sg-num-bold">
                      {gp.yourSecretOTP?.codeToGiveSellerAfterInspection ||
                        gp.yourSecretOTP?.codeToGiveBuyerForBarterLot ||
                        gp.yourSecretOTP?.buyerHandoverOTP ||
                        "****"}
                    </b>
                  </div>
                </div>

                <div className="md:col-span-8 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-emerald-800 flex items-center gap-1">
                        <SgIcon name="mapPin" size={12} />
                        <span>Unlocked Seller Godam & Map</span>
                      </span>
                      <p className="text-sm font-extrabold text-slate-900">
                        {gp.sellerDetails.shopName} ({gp.sellerDetails.ownerName})
                      </p>
                      <p className="text-emerald-800 font-extrabold sg-num-bold">
                        Phone: {gp.sellerDetails.phone}
                      </p>
                      <p className="text-slate-600">
                        Address: {gp.sellerDetails.exactPickupAddress}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-600">
                        Unlocked Buyer Party
                      </span>
                      <p className="text-sm font-extrabold text-slate-900">
                        {gp.buyerDetails.shopName} ({gp.buyerDetails.ownerName})
                      </p>
                      <p className="text-slate-800 font-extrabold sg-num-bold">
                        Phone: {gp.buyerDetails.phone}
                      </p>
                      <p className="text-slate-600">
                        Shop: {gp.buyerDetails.exactShopAddress}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block">Approved Cartons</span>
                      <b className="text-sm font-extrabold text-slate-900 sg-num-bold">
                        {gp.dealSummary.requestedCartons} Cartons
                      </b>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block">Spot Payable Cash</span>
                      <b className="text-sm font-extrabold text-emerald-700 sg-num-bold">
                        PKR {Number(gp.dealSummary.cashPayableOnSpotPKR || 0).toLocaleString()}
                      </b>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-500 block">Status</span>
                      <b className="text-xs font-extrabold text-amber-700">{gp.status}</b>
                    </div>
                  </div>
                </div>
              </div>

              <div className="sg-bp-perforation" />

              <div className="sg-bp-4actions">
                <button
                  type="button"
                  onClick={() => setActiveAction("otp")}
                  className={`sg-bp-action-btn otp ${activeAction === "otp" ? "selected" : ""}`}
                >
                  <SgIcon name="check" size={18} />
                  <span>Enter 4-Digit OTP</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAction("chhoot")}
                  className={`sg-bp-action-btn chhoot ${activeAction === "chhoot" ? "selected" : ""}`}
                >
                  <SgIcon name="calculator" size={18} />
                  <span>Request Panchayat Chhoot</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAction("kist")}
                  className={`sg-bp-action-btn kist ${activeAction === "kist" ? "selected" : ""}`}
                >
                  <SgIcon name="truck" size={18} />
                  <span>Log Kist-Waar Pickup</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAction("defect")}
                  className={`sg-bp-action-btn defect ${activeAction === "defect" ? "selected" : ""}`}
                >
                  <SgIcon name="camera" size={18} />
                  <span>Report Live Defect (Camera + GPS)</span>
                </button>
              </div>

              {activeAction === "otp" && (
                <form
                  onSubmit={handleVerifyOtp}
                  className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3"
                >
                  <span className="text-xs font-extrabold text-emerald-900 block">
                    Cash Spot Par Confirm Karein (Buyer ne maal dekh liya + cash de diya)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Enter Buyer 4-Digit Handover OTP..."
                      value={buyerOtpInput}
                      onChange={(e) => setBuyerOtpInput(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-emerald-300 text-sm font-extrabold sg-num-bold"
                    />
                    {gp.dealSummary.proposalType === "Barter_Swap" && (
                      <input
                        type="text"
                        required
                        placeholder="Seller Barter OTP..."
                        value={sellerBarterOtpInput}
                        onChange={(e) => setSellerBarterOtpInput(e.target.value)}
                        className="w-40 px-3.5 py-2.5 rounded-xl border border-emerald-300 text-sm font-extrabold"
                      />
                    )}
                    <button
                      type="submit"
                      disabled={verifying}
                      className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                    >
                      {verifying ? "Verifying..." : "Verify OTP & Complete Deal"}
                    </button>
                  </div>
                </form>
              )}

              {activeAction === "chhoot" && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                  <span className="text-xs font-extrabold text-amber-900 block">
                    On-Spot "Mandi Panchayat Chhoot" (Settle 2-4 Dented Cartons Without Canceling Deal)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <input
                      type="number"
                      min="1"
                      value={damagedCartons}
                      onChange={(e) => setDamagedCartons(e.target.value)}
                      placeholder="Damaged Cartons"
                      className="px-3 py-2 rounded-xl border border-amber-300 text-xs font-bold"
                    />
                    <input
                      type="number"
                      min="100"
                      value={chhootAmount}
                      onChange={(e) => setChhootAmount(e.target.value)}
                      placeholder="Chhoot Discount PKR"
                      className="px-3 py-2 rounded-xl border border-amber-300 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleRequestSpotChhoot}
                      className="py-2 px-3 rounded-xl bg-amber-600 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                    >
                      Buyer Request Chhoot
                    </button>
                    <button
                      type="button"
                      onClick={handleApproveSpotChhoot}
                      className="py-2 px-3 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                    >
                      Seller Approve Chhoot
                    </button>
                  </div>
                </div>
              )}

              {activeAction === "kist" && (
                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-3">
                  <span className="text-xs font-extrabold text-sky-900 block">
                    Log Kist-Waar (Partial Carton) Multi-Trip Pickup ({partialTrips.length} Trips Logged)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="number"
                      value={partialCartons}
                      onChange={(e) => setPartialCartons(e.target.value)}
                      placeholder="Cartons This Trip"
                      className="px-3 py-2 rounded-xl border border-sky-300 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(e.target.value)}
                      placeholder="Suzuki / Rickshaw #"
                      className="px-3 py-2 rounded-xl border border-sky-300 text-xs font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleRecordPartialTrip}
                      className="py-2 px-3 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                    >
                      Save Kist-Waar Trip
                    </button>
                  </div>
                </div>
              )}

              {activeAction === "defect" && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-3">
                  <span className="text-xs font-extrabold text-red-700 block">
                    Report Live Defect at Godam Gate (Camera + GPS Tagging &rarr; 100% Unlock Fee Refund)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Describe expired/fake/damaged cartons..."
                      className="px-3 py-2 rounded-xl border border-red-300 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={gpsLocation}
                      onChange={(e) => setGpsLocation(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-red-300 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSpotReject}
                    className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                  >
                    Reject Defective Lot & Claim 100% Instant Wallet Refund
                  </button>
                </div>
              )}

              <div className="sg-gp-extra-grid text-xs">
                <div className="sg-gp-extra-box">
                  <span className="font-extrabold text-slate-800">
                    0.75% Transit Takaful
                  </span>
                  <input
                    type="number"
                    value={takafulValue}
                    onChange={(e) => setTakafulValue(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleActivateTakaful}
                    className="py-1.5 px-2 rounded-lg bg-emerald-700 font-extrabold sg-btn-white-text cursor-pointer"
                  >
                    0.75% Takaful
                  </button>
                </div>

                <div className="sg-gp-extra-box">
                  <span className="font-extrabold text-slate-800">
                    Tang-Gali Hath-Thela & Night Truck Window
                  </span>
                  <select
                    value={bazaarZone}
                    onChange={(e) => setBazaarZone(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border text-xs"
                  >
                    <option value="Jodia Bazaar (Karachi)">Jodia Bazaar (Karachi)</option>
                    <option value="Bolton Market (Karachi)">Bolton Market (Karachi)</option>
                    <option value="Shah Alam / Akbari Mandi (Lahore)">Shah Alam / Akbari Mandi</option>
                    <option value="Raja Bazaar (Rawalpindi)">Raja Bazaar (Rawalpindi)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleConfigureBazaarWindow}
                    className="py-1.5 px-3 rounded-lg bg-amber-600 font-extrabold sg-btn-white-text cursor-pointer"
                  >
                    Schedule Pickup Window
                  </button>
                </div>

                <div className="sg-gp-extra-box">
                  <span className="font-extrabold text-slate-800">
                    5-Star Rating & SHA-256 FBR Tax Certificate
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      value={ratingStars}
                      onChange={(e) => setRatingStars(e.target.value)}
                      className="px-2 py-1.5 rounded-lg border text-xs"
                    >
                      <option value={5}>5 Stars</option>
                      <option value={4}>4 Stars</option>
                      <option value={3}>3 Stars</option>
                    </select>
                    <input
                      type="text"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="col-span-2 px-2 py-1.5 rounded-lg border text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleRateDeal}
                      className="py-1.5 px-2 rounded-lg bg-emerald-700 font-extrabold sg-btn-white-text cursor-pointer"
                    >
                      Rate Deal
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateTaxCert}
                      className="py-1.5 px-2 rounded-lg bg-slate-800 text-slate-900 font-extrabold cursor-pointer"
                    >
                      FBR Tax Cert
                    </button>
                  </div>
                </div>
              </div>

              {taxCertificate && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900 font-bold">
                  Official FBR Liquidation Tax Certificate Generated: #
                  {taxCertificate.certificateNumber || "CERT-SHA256-VERIFIED"} | Write-Off Loss: PKR{" "}
                  {Number(taxCertificate.totalWriteOffLossPKR || 0).toLocaleString()}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
