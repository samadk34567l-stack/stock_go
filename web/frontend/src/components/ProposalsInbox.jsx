import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import "./ProposalsInbox.css";

export default function ProposalsInbox({
  onOpenChat,
  onOpenGatePass,
  showToast,
}) {
  const [boxTab, setBoxTab] = useState("incoming");
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [counterInputs, setCounterInputs] = useState({});

  const loadProposals = async () => {
    setLoading(true);
    try {
      const [incRes, outRes] = await Promise.all([
        stockgoApi.getIncomingProposals(),
        stockgoApi.getOutgoingProposals(),
      ]);
      setIncoming(incRes.proposals || []);
      setOutgoing(outRes.proposals || []);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProposals();
  }, []);

  const handleSellerAction = async (proposalId, action) => {
    try {
      const payload = { action };
      if (action === "Counter") {
        const amt = Number(counterInputs[proposalId]);
        if (!amt || amt <= 0) {
          showToast("Counter-Offer ke liye sahi PKR rakam darj karein!", true);
          return;
        }
        payload.counterCashAmount = amt;
      }
      const res = await stockgoApi.sellerRespondProposal(proposalId, payload);
      showToast(` ${res.message}`);
      loadProposals();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleBuyerCounterResponse = async (proposalId, action) => {
    try {
      const res = await stockgoApi.buyerRespondCounter(proposalId, action);
      showToast(` ${res.message}`);
      loadProposals();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleWithdraw = async (proposalId) => {
    try {
      const res = await stockgoApi.buyerWithdrawProposal(proposalId);
      showToast(`↩ ${res.message}`);
      loadProposals();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleUnlockDeal = async (proposalId) => {
    try {
      const res = await stockgoApi.unlockDealAndContacts(proposalId);
      showToast(` ${res.message}`);
      loadProposals();
      if (onOpenGatePass) onOpenGatePass(proposalId);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleMurabahaUnlock = async (proposalId) => {
    try {
      const res = await stockgoApi.executeMurabahaCreditDeal(proposalId);
      showToast(` ${res.message}`);
      loadProposals();
      if (onOpenGatePass) onOpenGatePass(proposalId);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      Pending_Seller_Review: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      Countered_By_Seller: "bg-purple-500/20 text-purple-300 border-purple-500/40",
      Accepted_Awaiting_Fee: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      GatePass_Active_48h: "bg-teal-500/20 text-teal-300 border-teal-500/40",
      Completed_Handover: "bg-sky-500/20 text-sky-300 border-sky-500/40",
      Rejected_On_Spot: "bg-rose-500/20 text-rose-300 border-rose-500/40",
      Cancelled_Expired: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    };
    return map[status] || "bg-slate-800 text-slate-300 border-slate-700";
  };

  const listToRender = boxTab === "incoming" ? incoming : outgoing;

  return (
    <section className="space-y-6">
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400"> B2B Bhao-Tao, 1% Unlock & 48h Gate-Pass Desk
          </span>
          <h2 className="text-2xl font-extrabold text-white mt-1"> Cash Bids, Counter-Offers & Digital Gate-Pass Inbox
          </h2>
          <p className="text-xs text-slate-400 mt-0.5"> Deal accept hone ke baad visit gate-pass lein. Buyer seller ke paas ja kar maal dekh kar cash dega; wallet se sirf 1% seller aur 1% buyer commission handover par katega.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
          <button
            type="button" onClick={() => setBoxTab("incoming")}
            className={
              boxTab === "incoming"
                ? "px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 cursor-pointer"
                : "px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            }
          > Aayi Hui Offers ({incoming.length})
          </button>
          <button
            type="button" onClick={() => setBoxTab("outgoing")}
            className={
              boxTab === "outgoing"
                ? "px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-500 text-slate-950 cursor-pointer"
                : "px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
            }
          > Bheji Gayi Offers ({outgoing.length})
          </button>
        </div>
      </div> {loading ? (
        <div className="py-12 text-center text-slate-400 text-sm"> Loading Deals & Proposals from MongoDB Atlas...
        </div> ) : listToRender.length === 0 ? (
        <div className="p-10 rounded-3xl bg-slate-900 border border-slate-800 text-center text-sm text-slate-400"> Is waqt {boxTab === "incoming" ? "aap ke maal par koi incoming offer" : "aap ki bheji gayi koi offer"} mojood nahi hai.
        </div> ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5"> {listToRender.map((prop) => {
            const party = boxTab === "incoming" ? prop.buyer : prop.seller;
            const partyTitle =
              party?.shopName ||
              party?.maskedTitle ||
              "Verified Mandi Counterparty";

            return (
              <div
                key={prop._id}
                className="sg-proposal-card p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${getStatusBadge(
                        prop.status
                      )}`}
                    > {prop.status}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-950 border border-slate-800 text-teal-300"> {prop.proposalType === "Barter_Swap"
                        ? "Smart Barter Swap"
                        : "Naqad Cash Bid"}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-white"> {prop.targetListing?.title || "Wholesale Lot"}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5"> {prop.contactsUnlocked ? "" : ""} Party:{" "}
                      <b className="text-slate-200">{partyTitle}</b> {prop.contactsUnlocked && party?.phone && (
                        <span className="ml-2 text-emerald-400 font-bold"> {party.phone}
                        </span> )}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block">Requested Cartons</span>
                      <b className="text-base font-extrabold text-white"> {prop.requestedCartons} Cartons
                      </b>
                    </div> {prop.proposalType === "Cash_Bid" ? (
                      <div className="text-right">
                        <span className="text-slate-400 block">Offered Cash Bid</span>
                        <b className="text-base font-extrabold text-emerald-400"> PKR {Number(prop.offeredCashAmount || 0).toLocaleString()}
                        </b> {prop.sellerCounterCashAmount && (
                          <span className="block text-purple-300 font-bold mt-0.5"> Counter: PKR{" "}
                            {Number(prop.sellerCounterCashAmount).toLocaleString()}
                          </span> )}
                      </div> ) : (
                      <div className="text-right">
                        <span className="text-slate-400 block">Barter Top-Up Diff</span>
                        <b className="text-sm font-extrabold text-purple-300"> PKR {Number(prop.barterCalculatedDiffCash || 0).toLocaleString()}
                        </b>
                        <span className="block text-[11px] text-slate-400"> Swap: {prop.barterOfferedListing?.title || "Barter Lot"}
                        </span>
                      </div> )}
                  </div>
                </div>

                <div className="space-y-2.5 pt-2"> {boxTab === "incoming" &&
                    prop.status === "Pending_Seller_Review" && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button" onClick={() => handleSellerAction(prop._id, "Accept")}
                            className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                          > Accept Deal
                          </button>
                          <button
                            type="button" onClick={() => handleSellerAction(prop._id, "Reject")}
                            className="py-2.5 px-4 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-extrabold text-xs cursor-pointer"
                          > Reject
                          </button>
                        </div> {prop.proposalType === "Cash_Bid" && (
                          <div className="flex items-center gap-2">
                            <input
                              type="number" placeholder="Counter Rate (PKR)..."value={counterInputs[prop._id] || ""}
                              onChange={(e) => setCounterInputs({
                                  ...counterInputs,
                                  [prop._id]: e.target.value,
                                })
                              }
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                            />
                            <button
                              type="button" onClick={() => handleSellerAction(prop._id, "Counter")}
                              className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-extrabold text-xs cursor-pointer"
                            > Send Counter
                            </button>
                          </div> )}
                      </div> )}

                  {boxTab === "outgoing" &&
                    prop.status === "Countered_By_Seller" && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button" onClick={() => handleBuyerCounterResponse(prop._id, "Accept")
                          }
                          className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                        > Accept Counter (PKR{" "}
                          {Number(prop.sellerCounterCashAmount).toLocaleString()})
                        </button>
                        <button
                          type="button" onClick={() => handleBuyerCounterResponse(prop._id, "Reject")
                          }
                          className="py-2.5 px-3 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 font-extrabold text-xs cursor-pointer"
                        > Decline Counter
                        </button>
                      </div> )}

                  {boxTab === "outgoing" &&
                    prop.status === "Pending_Seller_Review" && (
                      <button
                        type="button" onClick={() => handleWithdraw(prop._id)}
                        className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                      > ↩ Withdraw My Offer
                      </button> )}

                  {prop.status === "Accepted_Awaiting_Fee" && (
                    <div className="space-y-2">
                      <button
                        type="button" onClick={() => handleUnlockDeal(prop._id)}
                        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-lg cursor-pointer"
                      > Visit Gate-Pass Lein (Cash Spot Par, Commission Handover Par)
                      </button> {boxTab === "outgoing" && prop.proposalType === "Cash_Bid" && (
                        <button
                          type="button" onClick={() => handleMurabahaUnlock(prop._id)}
                          className="w-full py-2 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-extrabold text-xs cursor-pointer"
                        > Unlock via 14-Day Halal Murabaha Credit (2.5% Markup)
                        </button> )}
                    </div> )}

                  {["GatePass_Active_48h", "Completed_Handover"].includes(
                    prop.status
                  ) && (
                    <button
                      type="button" onClick={() => onOpenGatePass && onOpenGatePass(prop._id)}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 text-slate-950 font-extrabold text-xs shadow-md cursor-pointer"
                    > View 48h Digital Gate-Pass, Unlocked Contacts & OTP ({prop.gatePassCode || "Active"})
                    </button> )}

                  <button
                    type="button" onClick={() => onOpenChat(prop._id)}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-700 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  > Open Anti-Bypass Encrypted Chat Room
                  </button>
                </div>
              </div> );
          })}
        </div> )}
    </section> );
}
