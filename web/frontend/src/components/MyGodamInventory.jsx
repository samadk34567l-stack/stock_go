import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import LotCard from "./LotCard";
import "./MyGodamInventory.css";

export default function MyGodamInventory({
  onSwitchTab,
  onOpenMunafa,
  onOpenParcha,
  onOpenSyndicate,
  showToast,
}) {
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const data = await stockgoApi.getMyInventory();
      setLots(data.listings || []);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleSlashPrice = async (listingId) => {
    try {
      const res = await stockgoApi.slashPriceTenPercent(listingId);
      showToast(` ${res.message}`);
      loadInventory();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleStartAuction = async (listingId) => {
    try {
      const res = await stockgoApi.startFlashAuction24h(listingId, 24, 1000);
      showToast(` ${res.message}`);
      onSwitchTab("auctions");
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  return (
    <section className="space-y-6">
      <div className="sg-godam-banner p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-white"> Mera Godam (My Posted Wholesale Lots)
          </h2>
          <p className="text-xs text-slate-400 mt-1"> Yahan se aap apni lots par 1-Click -10% Hot Price Drop ya ** 24h Live Neelami (Flash Auction)** shuru kar sakte hain!
          </p>
        </div>
        <button
          type="button" onClick={() => onSwitchTab("post")}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
        > Nayi Lot Add Karein
        </button>
      </div> {loading ? (
        <div className="py-10 text-center text-slate-400 text-sm"> Loading aap ka Godam Inventory...
        </div> ) : lots.length === 0 ? (
        <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400"> Aap ne abhi tak koi lot post nahi ki.
        </div> ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"> {lots.map((lot) => (
            <LotCard
              key={lot._id}
              lot={lot}
              isOwnerView={true}
              onOpenMunafa={onOpenMunafa}
              onOpenParcha={onOpenParcha}
              onOpenSyndicate={onOpenSyndicate}
              onSlashPrice={handleSlashPrice}
              onStartAuction={handleStartAuction}
            /> ))}
        </div> )}
    </section> );
}
