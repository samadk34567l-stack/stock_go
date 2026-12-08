import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { stockgoApi } from "../services/api";
import "./AdminAndInvestorHub.css";

export default function AdminAndInvestorHub({
  user,
  globalSearch = "",
  onUserRoleUpdated,
  showToast,
}) {
  const [searchParams] = useSearchParams();
  const [subTab, setSubTab] = useState("investor");
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (["investor", "kyc", "topups", "telemetry"].includes(tab)) setSubTab(tab);
  }, [searchParams]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [investorReport, setInvestorReport] = useState(null);
  const [kycStatusFilter, setKycStatusFilter] = useState("Approved");
  const [kycShops, setKycShops] = useState([]);
  const [pendingTopUps, setPendingTopUps] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [arbitrageData, setArbitrageData] = useState(null);
  const [telemetry, setTelemetry] = useState(null);
  const [loading, setLoading] = useState(false);
  const [launchReadiness, setLaunchReadiness] = useState(null);

  const isAdmin = Boolean(user && user.role === "admin");

  useEffect(() => {
    if (!isAdmin) return;
    stockgoApi
      .getLaunchReadiness()
      .then((res) => setLaunchReadiness(res?.readiness ?? res?.data?.readiness ?? null))
      .catch(() => {});
  }, [isAdmin]);
  const adminQuery = String(globalSearch || "").trim().toLowerCase();
  const matchesAdminQuery = (...values) =>
    !adminQuery || values.some((value) => String(value || "").toLowerCase().includes(adminQuery));
  const filteredKycShops = kycShops.filter((sh) =>
    matchesAdminQuery(sh.shopName, sh.ownerName, sh.phone, sh.email, sh.city, sh.area, sh.shopCategory, sh.role)
  );
  const filteredPendingTopUps = pendingTopUps.filter((tx) =>
    matchesAdminQuery(tx.user?.shopName, tx.user?.phone, tx.amount, tx._id, tx.status, tx.paymentMethod)
  );
  const filteredDisputes = disputes.filter((d) =>
    matchesAdminQuery(d.targetListing?.title, d.rejectionReason, d.seller?.shopName, d._id)
  );
  const filteredArbitrageOpportunities = (arbitrageData?.arbitrageOpportunities || []).filter((op) =>
    matchesAdminQuery(op.title, op.buyFromCity, op.targetHighDemandCity)
  );

  const loadCurrentTab = async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      if (subTab === "telemetry") {
        const [arbRes, telRes] = await Promise.all([
          stockgoApi.getCityArbitrageRadar().catch(() => null),
          stockgoApi.getSystemTelemetry().catch(() => null),
        ]);
        setArbitrageData(arbRes);
        setTelemetry(telRes);
        setLoading(false);
        return;
      }

      if (subTab === "investor") {
        const [admRes, invRes] = await Promise.all([
          stockgoApi.getAdminAnalytics(),
          stockgoApi.getInvestorReport(),
        ]);
        setAdminOverview(admRes.adminOverview);
        setInvestorReport(invRes.investorAuditReport);
      } else if (subTab === "kyc") {
        const res = await stockgoApi.getKycList(kycStatusFilter);
        setKycShops(res.shops || []);
      } else if (subTab === "topups") {
        const [topRes, dispRes] = await Promise.all([
          stockgoApi.getPendingTopUps(),
          stockgoApi.getDisputedDeals(),
        ]);
        setPendingTopUps(topRes.pendingTopUps || []);
        setDisputes(dispRes.disputes || []);
      }
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentTab();
  }, [subTab, kycStatusFilter, isAdmin]);

  const handleKycDecision = async (userId, payload) => {
    try {
      const res = await stockgoApi.verifyShopKYC(userId, payload);
      showToast(` ${res.message}`);
      loadCurrentTab();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleTopUpReview = async (txId, status) => {
    try {
      const res = await stockgoApi.reviewTopUpReceipt(txId, status);
      showToast(` ${res.message}`);
      loadCurrentTab();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleResolveDispute = async (proposalId, decision) => {
    try {
      const res = await stockgoApi.resolveDefectDispute(proposalId, decision);
      showToast(` ${res.message}`);
      loadCurrentTab();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const tabs = [
    { id: "investor", label: "Chief-Investor Audit & GMV" },
    { id: "kyc", label: "KYC & Drug License Control" },
    { id: "topups", label: "Top-Up Receipts & Fraud Disputes" },
    { id: "telemetry", label: "Arbitrage Radar & Server APM" },
  ];

  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white border-2 border-red-200 text-center space-y-4 shadow-lg">
        <span className="inline-block px-3 py-1 rounded-full bg-red-600 text-xs font-extrabold sg-btn-white-text">
          403 FORBIDDEN — STRICT ADMIN ACCESS ONLY
        </span>
        <h2 className="text-xl font-extrabold text-slate-900">
          Yeh Dashboard Sirf Authorized StockGo Admin Ke Liye Hai
        </h2>
        <p className="text-xs text-slate-600">
          Normal shopkeeper ya buyer accounts is Admin Control Center ko open ya unlock nahi kar sakte.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="sg-admin-hero p-6 sm:p-8 rounded-3xl border border-amber-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-700 sg-btn-white-text">
              Authorized StockGo Admin & Chief-Investor Control Center
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
              StockGo Executive Governance, Revenue & Telemetry Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Platform GMV, 4 Revenue Streams, KYC & DRAP Drug License Approvals, JazzCash Top-Up Verification aur Live Server APM Telemetry.
            </p>
          </div>
          <span className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs font-extrabold text-emerald-800">
            Verified Admin Session Active
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer ${
                subTab === t.id
                  ? "bg-amber-600 sg-btn-white-text shadow-lg"
                  : "bg-slate-950/80 text-slate-300 border border-slate-800 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-xs"> Loading Executive Data from MongoDB Atlas...
        </div> ) : (
        <> {subTab === "investor" && adminOverview && investorReport && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sg-kpi-card p-5 rounded-3xl bg-slate-900 border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold"> Total Platform Net Revenue
                  </span>
                  <p className="text-2xl font-extrabold text-emerald-400 mt-1"> PKR{" "}
                    {Number(
                      adminOverview.totalPlatformRevenuePKR || 0
                    ).toLocaleString()}
                  </p>
                  <span className="text-[11px] text-slate-500"> 1% Deal Fees + Boosts + Pro SaaS
                  </span>
                </div>

                <div className="sg-kpi-card p-5 rounded-3xl bg-slate-900 border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold"> Total Wholesale GMV Traded
                  </span>
                  <p className="text-2xl font-extrabold text-amber-400 mt-1"> PKR{" "}
                    {Number(
                      investorReport.unitEconomicsAndRevenue
                        ?.totalGMVRecoveredPKR || 0
                    ).toLocaleString()}
                  </p>
                  <span className="text-[11px] text-slate-500"> Completed Handover Volume
                  </span>
                </div>

                <div className="sg-kpi-card p-5 rounded-3xl bg-slate-900 border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold"> SaaS MRR & Annual Run-Rate
                  </span>
                  <p className="text-2xl font-extrabold text-teal-400 mt-1"> PKR{" "}
                    {Number(
                      investorReport.unitEconomicsAndRevenue
                        ?.monthlyRecurringRevenuePKR || 0
                    ).toLocaleString()}
                    /mo
                  </p>
                  <span className="text-[11px] text-slate-500"> ARR: PKR{" "}
                    {Number(
                      investorReport.unitEconomicsAndRevenue
                        ?.annualRunRateFromSubscriptionsPKR || 0
                    ).toLocaleString()}
                  </span>
                </div>

                <div className="sg-kpi-card p-5 rounded-3xl bg-slate-900 border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold"> ESG Waste & CO2 Prevented
                  </span>
                  <p className="text-2xl font-extrabold text-sky-400 mt-1"> {Number(
                      investorReport.esgAndSustainabilityImpact
                        ?.estimatedCommercialWastePreventedKg || 0
                    ).toLocaleString()}{" "}
                    Kg
                  </p>
                  <span className="text-[11px] text-slate-500"> CO2 Saved:{" "}
                    {Number(
                      investorReport.esgAndSustainabilityImpact
                        ?.estimatedCO2FootprintSavedKg || 0
                    ).toLocaleString()}{" "}
                    Kg
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
                  <h3 className="text-base font-extrabold text-white"> 3 Core Revenue Streams Breakdown
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex justify-between">
                      <span className="text-slate-300"> 1. 2% Deal Unlock Commissions (1% + 1%)
                      </span>
                      <b className="text-emerald-400"> PKR{" "}
                        {Number(
                          adminOverview.revenueStreamsBreakdown
                            ?.stream1_DealUnlockCommissionsPKR || 0
                        ).toLocaleString()}
                      </b>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex justify-between">
                      <span className="text-slate-300"> 2. Featured Urgent Lot Boosts (PKR 500)
                      </span>
                      <b className="text-amber-400"> PKR{" "}
                        {Number(
                          adminOverview.revenueStreamsBreakdown
                            ?.stream2_FeaturedUrgentLotBoostsPKR || 0
                        ).toLocaleString()}
                      </b>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex justify-between">
                      <span className="text-slate-300"> 3. Pro Wholesaler Subscriptions (PKR 3,000/mo)
                      </span>
                      <b className="text-purple-300"> PKR{" "}
                        {Number(
                          adminOverview.revenueStreamsBreakdown
                            ?.stream3_ProWholesalerSubscriptionsPKR || 0
                        ).toLocaleString()}
                      </b>
                    </div>
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-3">
                  <h3 className="text-base font-extrabold text-white"> Marketplace Liquidity & Shop Network
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> Verified Active Shops
                      </span>
                      <b className="text-lg font-extrabold text-white"> {adminOverview.verifiedShopsCount}
                      </b>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> Active Supply Lots
                      </span>
                      <b className="text-lg font-extrabold text-emerald-400"> {adminOverview.activeListingsCount}
                      </b>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> Completed Handover Deals
                      </span>
                      <b className="text-lg font-extrabold text-teal-400"> {adminOverview.completedDealsCount}
                      </b>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> Pro SaaS Subscribers
                      </span>
                      <b className="text-lg font-extrabold text-amber-400"> {adminOverview.proSubscribersCount}
                      </b>
                    </div>
                  </div>
                </div>
              </div>
            </div> )}

          {subTab === "kyc" && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <h3 className="text-base font-extrabold text-white"> Shopkeeper KYC, Drug License & Factory Direct Verification (
                  {filteredKycShops.length})
                </h3>
                <div className="flex gap-2"> {["Pending", "Approved", "Rejected"].map((st) => (
                    <button
                      key={st}
                      type="button" onClick={() => setKycStatusFilter(st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                        kycStatusFilter === st
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-950 text-slate-300 border border-slate-800"
                      }`}
                    > {st}
                    </button> ))}
                </div>
              </div> {filteredKycShops.length === 0 ? (
                <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400"> `{kycStatusFilter}` list mein koi dukan nahi mili.
                </div> ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4"> {filteredKycShops.map((sh) => (
                    <div
                      key={sh._id}
                      className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500/20 text-emerald-300"> {sh.shopCategory} • {sh.role}
                        </span>
                        <span className="text-xs text-slate-400"> {sh.area}, {sh.city}
                        </span>
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-white"> {sh.shopName} ({sh.ownerName})
                        </h4>
                        <p className="text-xs text-slate-400"> {sh.phone} |  {sh.email}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                        <button
                          type="button" onClick={() => handleKycDecision(sh._id, {
                              kycStatus: "Approved",
                              role: "verified_shopkeeper",
                              hasDrugLicense: sh.hasDrugLicense,
                            })
                          }
                          className="py-2 px-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-[11px] cursor-pointer"
                        > Approve Shop
                        </button>
                        <button
                          type="button" onClick={() => handleKycDecision(sh._id, {
                              kycStatus: "Approved",
                              role: "verified_shopkeeper",
                              hasDrugLicense: true,
                            })
                          }
                          className="py-2 px-2.5 rounded-xl bg-sky-500 text-slate-950 font-extrabold text-[11px] cursor-pointer"
                        > Grant Drug License
                        </button>
                        <button
                          type="button" onClick={() => handleKycDecision(sh._id, {
                              kycStatus: "Approved",
                              role: "corporate_brand_factory",
                              hasDrugLicense: sh.hasDrugLicense,
                            })
                          }
                          className="py-2 px-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-[11px] cursor-pointer"
                        > Make Factory Direct
                        </button>
                      </div>
                    </div> ))}
                </div> )}
            </div> )}

          {subTab === "topups" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                <h3 className="text-base font-extrabold text-white"> Pending JazzCash / Raast Top-Up Receipts (
                  {filteredPendingTopUps.length})
                </h3> {filteredPendingTopUps.length === 0 ? (
                  <p className="text-xs text-slate-400"> Is waqt koi Top-Up receipt pending nahi hai.
                  </p> ) : (
                  filteredPendingTopUps.map((tx) => (
                    <div
                      key={tx._id}
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs"
                    >
                      <div className="flex justify-between">
                        <b className="text-white"> {tx.user?.shopName} ({tx.user?.phone})
                        </b>
                        <b className="text-emerald-400 text-sm"> +PKR {Number(tx.amount).toLocaleString()}
                        </b>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button" onClick={() => handleTopUpReview(tx._id, "Approved_Completed")
                          }
                          className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold cursor-pointer"
                        > Approve & Credit
                        </button>
                        <button
                          type="button" onClick={() => handleTopUpReview(tx._id, "Rejected")}
                          className="py-2 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/30 font-extrabold cursor-pointer"
                        > Reject
                        </button>
                      </div>
                    </div> ))
                )}
              </div>

              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                <h3 className="text-base font-extrabold text-white"> Spot Defect Disputes & 3-Strike Fraud Moderation (
                  {filteredDisputes.length})
                </h3> {filteredDisputes.length === 0 ? (
                  <p className="text-xs text-slate-400"> Is waqt koi Spot Defect Dispute mojood nahi hai.
                  </p> ) : (
                  filteredDisputes.map((d) => (
                    <div
                      key={d._id}
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs"
                    >
                      <b className="text-white block"> {d.targetListing?.title} — Reason: {d.rejectionReason}
                      </b>
                      <p className="text-slate-400"> Seller: {d.seller?.shopName} (Strikes:{" "}
                        {d.seller?.fraudStrikes || 0})
                      </p>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button" onClick={() => handleResolveDispute(d._id, "Uphold_Buyer_Claim")
                          }
                          className="py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold cursor-pointer"
                        > Uphold Buyer Refund
                        </button>
                        <button
                          type="button" onClick={() => handleResolveDispute(d._id, "Overturn_False_Claim")
                          }
                          className="py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold cursor-pointer"
                        > ↩ Overturn False Claim
                        </button>
                      </div>
                    </div> ))
                )}
              </div>
            </div> )}

          {subTab === "telemetry" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                <h3 className="text-base font-extrabold text-white"> 2026 Server APM Telemetry, LRU Cache & Socket.io Health
                </h3> {telemetry ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> MongoDB Atlas Pool
                      </span>
                      <b className="text-sm font-extrabold text-emerald-400"> {telemetry.databaseHealth?.connected
                          ? "Connected (ReadyState 1)"
                          : "Connecting"}
                      </b>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> Average API Latency
                      </span>
                      <b className="text-sm font-extrabold text-teal-400"> {telemetry.apmPerformanceMetrics
                          ?.averageResponseTimeMs || 0}{" "}
                        ms
                      </b>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> In-Memory LRU Cache
                      </span>
                      <b className="text-sm font-extrabold text-amber-400"> {telemetry.inMemoryLruCache?.hitRatePercent || 0}% Hit
                        Rate ({telemetry.inMemoryLruCache?.activeKeysCount || 0}{" "}
                        Keys)
                      </b>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                      <span className="text-slate-400 block"> Node.js Memory & Uptime
                      </span>
                      <b className="text-sm font-extrabold text-sky-400"> {telemetry.serverResourceUsage?.heapUsedMB} MB •{" "}
                        {telemetry.serverResourceUsage?.uptimeSeconds}s
                      </b>
                    </div>
                  </div> ) : (
                  <p className="text-xs text-slate-400"> Telemetry loading...
                  </p> )}
              </div>

              <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
                <h3 className="text-base font-extrabold text-white"> Inter-City Price Arbitrage Radar (Karachi ↔ Lahore ↔ Faisalabad)
                </h3> {filteredArbitrageOpportunities.length > 0 ? (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto"> {filteredArbitrageOpportunities
                      .slice(0, 4)
                      .map((op, i) => (
                        <div
                          key={i}
                          className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                        >
                          <div>
                            <b className="text-white block">{op.title}</b>
                            <span className="text-slate-400"> Buy in {op.buyFromCity} → Sell in{" "}
                              {op.targetHighDemandCity}
                            </span>
                          </div>
                          <b className="text-emerald-400"> Net Profit: PKR{" "}
                            {Number(
                              op.estimatedNetArbitrageProfitPKR || 0
                            ).toLocaleString()}
                          </b>
                        </div> ))}
                  </div> ) : (
                  <p className="text-xs text-slate-400"> Jaise hi alag-alag shehron mein lots post hongi, AI Arbitrage Radar yahan munafa farq dikhayega.
                  </p> )}
              </div>
            </div> )}
        </> )}
    </section> );
}

