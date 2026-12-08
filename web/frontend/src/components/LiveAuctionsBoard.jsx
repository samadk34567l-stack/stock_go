import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import { stockgoApi } from "../services/api";
import "./LiveAuctionsBoard.css";

export default function LiveAuctionsBoard({ user, onRequireAuth, showToast }) {
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bidInputs, setBidInputs] = useState({});

  const loadAuctions = async () => {
    setLoading(true);
    try {
      const res = await stockgoApi.getLiveWholesaleAuctions();
      const list = res.liveAuctions || [];
      setAuctions(list);
      const initialInputs = {};
      list.forEach((a) => {
        initialInputs[a.listingId] = a.nextMinimumRequiredBidPKR;
      });
      setBidInputs(initialInputs);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuctions();

    const token = localStorage.getItem("stockgo_token");
    const socket = io(stockgoApi.getBaseUrl(), {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socket.on("live_auction_bid", (update) => {
      setAuctions((prev) => prev.map((a) => {
          if (String(a.listingId) !== String(update.listingId)) return a;
          return {
            ...a,
            currentHighestBidPKR: update.currentHighestBidPKR,
            nextMinimumRequiredBidPKR: update.nextMinimumRequiredBidPKR,
            totalBidsCount: update.totalBidsPlaced,
            countdownTimer: {
              ...a.countdownTimer,
              auctionEndsAt: update.auctionEndsAt,
            },
          };
        })
      );
      setBidInputs((prev) => ({
        ...prev,
        [update.listingId]: update.nextMinimumRequiredBidPKR,
      }));
    });

    return () => socket.disconnect();
  }, []);

  const handlePlaceBid = async (listingId, customAmount) => {
    if (!user) {
      showToast("Neelami mein boli lagane ke liye pehle Login karein!", true);
      onRequireAuth();
      return;
    }
    try {
      const amt = Number(customAmount || bidInputs[listingId]);
      const res = await stockgoApi.placeFlashAuctionBid(listingId, amt);
      showToast(` ${res.message}`);
      loadAuctions();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleFinalize = async (listingId) => {
    try {
      const res = await stockgoApi.finalizeWholesaleAuction(listingId);
      showToast(` ${res.message}`);
      loadAuctions();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  return (
    <section className="space-y-6">
      <div className="sg-auction-hero p-6 sm:p-8 rounded-3xl border border-amber-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="sg-live-pulse px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500 text-slate-950"> LIVE B2B WHOLESALE NEELAMI
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-900 text-amber-300 border border-amber-500/30"> 5-Min Anti-Sniping Timer Active
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white"> Live Wholesale Flash Auctions (Neelami Arena)
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1"> Aakhri 5 minute mein boli lagne par countdown khud 5 minute barh jata hai. Sab se bari boli lagane wale ke naam foran Accepted Deal ban jati hai!
          </p>
        </div>

        <button
          type="button" onClick={loadAuctions}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 font-extrabold text-xs cursor-pointer shrink-0"
        > Refresh Live Neelami
        </button>
      </div> {loading ? (
        <div className="py-12 text-center text-slate-400 text-sm"> Loading Live Wholesale Auctions from MongoDB Atlas...
        </div> ) : auctions.length === 0 ? (
        <div className="p-10 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-2">
          <p className="text-lg font-extrabold text-white"> Is waqt koi Live Wholesale Neelami active nahi hai
          </p>
          <p className="text-xs text-slate-400"> Aap "Mera Godam"mein ja kar apni kisi bhi Active Lot par 1-Click mein **24h Live Neelami** shuru kar sakte hain!
          </p>
        </div> ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6"> {auctions.map((auc) => (
            <div
              key={auc.listingId}
              className="sg-auction-card p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/40"> ⏳ {auc.countdownTimer?.formattedRemaining}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-950 border border-slate-800 text-emerald-300"> {auc.availableCartons} Cartons • {auc.totalBidsCount} Bids
                  </span>
                </div>

                <div>
                  <span className="text-xs font-bold text-teal-400"> {auc.category} • {auc.conditionGrade}
                  </span>
                  <h3 className="text-xl font-extrabold text-white mt-0.5"> {auc.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5"> {auc.maskedSellerInfo?.displayTitle}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/30 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-slate-400 block"> Current Highest Boli
                    </span>
                    <span className="text-2xl font-extrabold text-amber-400"> PKR {Number(auc.currentHighestBidPKR).toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-500 block"> 80% Starting Floor: PKR{" "}
                      {Number(auc.startingFloorBidPKR).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 block"> Next Minimum Boli
                    </span>
                    <span className="text-lg font-extrabold text-emerald-400"> PKR {Number(auc.nextMinimumRequiredBidPKR).toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-400 block"> Min Step: +PKR {Number(auc.minBidIncrementPKR).toLocaleString()}
                    </span>
                  </div>
                </div> {auc.recentBidHistory && auc.recentBidHistory.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1 text-[11px]">
                    <span className="font-bold text-slate-400 block"> Recent Live Bids:
                    </span> {auc.recentBidHistory.slice(0, 3).map((b, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-slate-300"
                      >
                        <span>{b.maskedBidderTitle}</span>
                        <b className="text-amber-300"> PKR {Number(b.bidAmountPKR).toLocaleString()}
                        </b>
                      </div> ))}
                  </div> )}
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number" min={auc.nextMinimumRequiredBidPKR}
                    value={bidInputs[auc.listingId] || auc.nextMinimumRequiredBidPKR}
                    onChange={(e) => setBidInputs({
                        ...bidInputs,
                        [auc.listingId]: e.target.value,
                      })
                    }
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-extrabold text-amber-400"
                  />
                  <button
                    type="button" onClick={() => handlePlaceBid(auc.listingId)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold text-xs shadow-lg cursor-pointer"
                  > Live Boli Lagayein →
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button" onClick={() => handlePlaceBid(
                        auc.listingId,
                        auc.nextMinimumRequiredBidPKR
                      )
                    }
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-xs border border-slate-700 cursor-pointer"
                  > Quick Bid PKR{" "}
                    {Number(auc.nextMinimumRequiredBidPKR).toLocaleString()}
                  </button>
                  <button
                    type="button" onClick={() => handleFinalize(auc.listingId)}
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs border border-slate-700 cursor-pointer"
                  > Seller Close & Award Winner
                  </button>
                </div>
              </div>
            </div> ))}
        </div> )}
    </section> );
}

