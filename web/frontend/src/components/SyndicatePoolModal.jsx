import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import "./SyndicatePoolModal.css";

export default function SyndicatePoolModal({
  lot,
  onClose,
  onSuccess,
  showToast,
}) {
  const [pool, setPool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pledgedCartons, setPledgedCartons] = useState(10);
  const [submitting, setSubmitting] = useState(false);

  const loadPool = async () => {
    setLoading(true);
    try {
      const res = await stockgoApi.getSyndicatePoolStatus(lot._id);
      setPool(res.syndicatePool);
      const rem = res.syndicatePool.remainingCartonsNeeded || 10;
      setPledgedCartons(Math.min(10, rem));
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPool();
  }, [lot._id]);

  const perCartonRate = Math.round(
    lot.askingClearancePrice / Math.max(1, lot.totalCartons)
  );
  const estimatedSharePKR = perCartonRate * Number(pledgedCartons || 0);

  const handlePledge = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await stockgoApi.pledgeSplitLotSyndicate(
        lot._id,
        Number(pledgedCartons)
      );
      showToast(` ${res.message}`);
      loadPool();
      if (
        res.syndicateSummary &&
        res.syndicateSummary.syndicateTriggeredDealsCount > 0
      ) {
        onSuccess();
      }
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
      <div className="sg-syndicate-modal max-w-xl w-full rounded-3xl bg-slate-900 border border-sky-500/40 p-6 space-y-5">
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-sky-500/20 text-sky-300 border border-sky-500/40"> Group-Buying Syndicate (Chhote Dukandaron Ki Committee Purchase)
            </span>
            <h3 className="text-lg font-extrabold text-white mt-2"> {lot.title}
            </h3>
            <p className="text-xs text-slate-400"> 3–5 Dukandar mil kar bari Factory/Wholesale lot ke cartons aapas mein baant kar khareedein!
            </p>
          </div>
          <button
            type="button" onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white font-bold cursor-pointer"
          >
            
          </button>
        </div> {loading || !pool ? (
          <div className="py-10 text-center text-slate-400 text-xs"> Loading Syndicate Committee Pool Status...
          </div> ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300"> Committee Pool Progress ({pool.totalPledgedCartons} /{" "}
                  {pool.availableCartons} Cartons Booked)
                </span>
                <span className="font-extrabold text-emerald-400"> {pool.poolFillPercentage}% Filled
                </span>
              </div>

              <div className="sg-pool-progress-track w-full h-3.5 rounded-full border border-slate-800">
                <div
                  className="sg-pool-progress-bar h-full rounded-full"style={{ width: `${Math.min(100, pool.poolFillPercentage)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span> {pool.participantsCount} Dukandar Shamil Hain</span>
                <span> Baqi Zaroorat:{" "}
                  <b className="text-sky-300"> {pool.remainingCartonsNeeded} Cartons
                  </b>
                </span>
              </div>
            </div> {pool.pledges && pool.pledges.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <span className="font-bold text-slate-400 block"> Shamil Dukandaron Ka Hissa:
                </span> {pool.pledges.map((p) => (
                  <div
                    key={p.participantNumber}
                    className="flex items-center justify-between text-slate-200 py-1 border-b border-slate-900 last:border-0"
                  >
                    <span> #{p.participantNumber} {p.maskedBuyer}
                    </span>
                    <b className="text-emerald-400"> {p.pledgedCartons} Ctns (PKR{" "}
                      {Number(p.proportionalCashPKR).toLocaleString()})
                    </b>
                  </div> ))}
              </div> )}

            <form onSubmit={handlePledge} className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-950 border border-sky-500/30 flex items-center justify-between">
                <div>
                  <label className="text-xs font-bold text-white block"> Aap Kitne Cartons Ka Hissa Dalna Chahte Hain?
                  </label>
                  <span className="text-[11px] text-sky-300"> Aap Ka Hissa: PKR {estimatedSharePKR.toLocaleString()} (PKR{" "}
                    {perCartonRate.toLocaleString()}/ctn)
                  </span>
                </div>
                <input
                  type="number" min="1" max={Math.max(1, pool.remainingCartonsNeeded)}
                  required
                  value={pledgedCartons}
                  onChange={(e) => setPledgedCartons(e.target.value)}
                  className="w-24 px-3 py-2 rounded-xl bg-slate-900 border border-sky-400 text-sm font-extrabold text-sky-300 text-center"
                />
              </div>

              <button
                type="submit" disabled={submitting || pool.remainingCartonsNeeded <= 0}
                className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-500 hover:from-sky-300 hover:to-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg cursor-pointer disabled:opacity-40"
              > {submitting
                  ? "Adding Your Pledge to Syndicate Pool..."
                  : ` ${pledgedCartons} Cartons (PKR ${estimatedSharePKR.toLocaleString()}) Committee Pool Mein Darj Karein →`}
              </button>
            </form>
          </div> )}
      </div>
    </div> );
}

