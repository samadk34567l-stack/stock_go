import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { stockgoApi } from "../services/api";
import "./EnterpriseSaasAndAiHub.css";

export default function EnterpriseSaasAndAiHub({
  user,
  onRequireAuth,
  showToast,
}) {
  const [searchParams] = useSearchParams();
  const [subTab, setSubTab] = useState("vip_sniper");
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (["vip_sniper", "ai_triangle", "credit_erp", "factory_qr"].includes(tab)) setSubTab(tab);
  }, [searchParams]);
  const [myLots, setMyLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState("");

  const [vipFeed, setVipFeed] = useState([]);
  const [sniperRules, setSniperRules] = useState([]);
  const [sniperForm, setSniperForm] = useState({
    category: "Grocery_FMCG",
    minDiscountPercent: 45,
    conditionGrade: "Grade_A_Sealed",
    maxBudgetPKR: 150000,
  });

  const [aiPriceForm, setAiPriceForm] = useState({
    category: "Grocery_FMCG",
    stockType: "Near_Expiry",
    conditionGrade: "Grade_A_Sealed",
    originalWholesaleValue: 300000,
    totalCartons: 60,
    daysLeftUntilExpiry: 35,
  });
  const [aiPricePrediction, setAiPricePrediction] = useState(null);
  const [aiMatchResult, setAiMatchResult] = useState(null);
  const [triangularRings, setTriangularRings] = useState(null);

  const [erpReport, setErpReport] = useState(null);
  const [creditReport, setCreditReport] = useState(null);
  const [factoryFeed, setFactoryFeed] = useState([]);
  const [recallBatchNo, setRecallBatchNo] = useState("");
  const [scannedInput, setScannedInput] = useState("");
  const [scanResult, setScanResult] = useState(null);

  useEffect(() => {
    if (user) {
      stockgoApi
        .getMyInventory()
        .then((res) => {
          const active = (res.listings || []).filter((l) => l.status === "Active");
          setMyLots(active);
          if (active[0]) setSelectedLotId(active[0]._id);
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (subTab === "vip_sniper") {
      stockgoApi
        .getVipEarlyAccessFeed()
        .then((res) => setVipFeed(res.vipEarlyAccessLots || []))
        .catch(() => {});
      if (user) {
        stockgoApi
          .getMySniperBotStatus()
          .then((res) => setSniperRules(res.activeSniperRules || []))
          .catch(() => {});
      }
    } else if (subTab === "credit_erp" && user) {
      stockgoApi
        .getB2BCreditScoreReport()
        .then((res) => setCreditReport(res.creditProfile))
        .catch(() => {});
    } else if (subTab === "factory_qr") {
      stockgoApi
        .getCorporateAndFactoryOutletFeed()
        .then((res) => setFactoryFeed(res.corporateFactoryLots || []))
        .catch(() => {});
    }
  }, [subTab, user]);

  const handleSubscribeVip = async (tier) => {
    if (!user) return onRequireAuth();
    try {
      const res = await stockgoApi.subscribeVipSaaSPlan(tier);
      showToast(` ${res.message}`);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleSaveSniperRule = async (e) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    try {
      const res = await stockgoApi.configureAutoBuySniperBot({
        ...sniperForm,
        minDiscountPercent: Number(sniperForm.minDiscountPercent),
        maxBudgetPKR: Number(sniperForm.maxBudgetPKR),
      });
      showToast(` ${res.message}`);
      const status = await stockgoApi.getMySniperBotStatus();
      setSniperRules(status.activeSniperRules || []);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handlePredictAiPrice = async (e) => {
    e.preventDefault();
    try {
      const res = await stockgoApi.predictFairClearancePrice(aiPriceForm);
      setAiPricePrediction(res.aiPricingAdvisor);
      showToast("AI Fair Clearance Price calculate ho gayi!");
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleRunAiMatchAndTriangle = async () => {
    if (!user) return onRequireAuth();
    if (!selectedLotId) {
      showToast("Pehle apne Godam ki ek Active Lot select karein!", true);
      return;
    }
    try {
      const [matchRes, triRes] = await Promise.all([
        stockgoApi.getAIBarterAndBuyerRecommendations(selectedLotId),
        stockgoApi.findTriangularBarterRings(selectedLotId),
      ]);
      setAiMatchResult(matchRes);
      setTriangularRings(triRes);
      showToast("AI Buyer Match & 3-Way Circular Barter Rings mil gaye!");
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleRunErpScan = async () => {
    if (!user) return onRequireAuth();
    try {
      const sampleSkus = [
        {
          title: "Tapal Family Mixture 95g",
          category: "Grocery_FMCG",
          cartons: 45,
          daysLeftUntilExpiry: 22,
          wholesaleValuePKR: 180000,
        },
        {
          title: "Peek Freans Sooper Carton",
          category: "Grocery_FMCG",
          cartons: 60,
          daysLeftUntilExpiry: 55,
          wholesaleValuePKR: 210000,
        },
        {
          title: "Lux Soap Master Case",
          category: "Cosmetics",
          cartons: 30,
          daysLeftUntilExpiry: 190,
          wholesaleValuePKR: 150000,
        },
      ];
      const res = await stockgoApi.scanStoreErpInventoryHealth(sampleSkus, false);
      setErpReport(res.erpHealthReport);
      showToast(` ${res.message}`);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleBrandRecall = async (e) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    try {
      const res = await stockgoApi.executeBrandBatchRecall({
        batchNumber: recallBatchNo.trim(),
        buyBackPercentageOfOriginal: 85,
      });
      showToast(` ${res.message}`);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleQrBarcodeScan = async (e) => {
    e.preventDefault();
    try {
      const res = await stockgoApi.scanQrGatePassOrBatchBarcode(
        scannedInput.trim()
      );
      setScanResult(res);
      showToast(` ${res.message}`);
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const subTabs = [
    { id: "vip_sniper", label: "VIP SaaS &  24/7 Sniper Bot" },
    { id: "ai_triangle", label: "AI Price Advisor &  3-Way Barter Ring" },
    { id: "credit_erp", label: "B2B Credit Score &  ERP Stock Scanner" },
    { id: "factory_qr", label: "Factory Outlet, Recall &  QR Scanner" },
  ];

  return (
    <section className="space-y-6">
      <div className="sg-ai-hub-hero p-6 sm:p-8 rounded-3xl border border-indigo-500/30 space-y-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"> Enterprise AI, Paid VIP SaaS, 3-Way Circular Barter & Mobile QR Hub
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2"> AI Sniper Bot, 3-Way Barter Rings, ERP Health Scanner & Credit Score
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1"> Yahan se aap Paid VIP Early-Access, 24/7 Auto-Buy Sniper Bot, 3-Dukan Circular Barter Loop, ERP Expiry Scanner aur Camera QR/Barcode Lookup chala sakte hain.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-2"> {subTabs.map((t) => (
            <button
              key={t.id}
              type="button" onClick={() => setSubTab(t.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer ${
                subTab === t.id
                  ? "bg-indigo-500 text-white shadow-lg"
                  : "bg-slate-950/80 text-slate-300 border border-slate-800 hover:text-white"
              }`}
            > {t.label}
            </button> ))}
        </div>
      </div> {subTab === "vip_sniper" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> 3-Tier Paid VIP SaaS Plans (2-Hour Early Access & 50% Fee Off)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"> {[
                {
                  tier: "Silver_Pro_3K",
                  name: "Silver Pro",
                  price: "PKR 3,000/mo",
                  perk: "50% Fee Off + Early Access",
                },
                {
                  tier: "Gold_Arbitrage_10K",
                  name: "Gold Arbitrage",
                  price: "PKR 10,000/mo",
                  perk: "AI Sniper Bot + Arbitrage Radar",
                },
                {
                  tier: "Enterprise_Factory_25K",
                  name: "Enterprise Factory",
                  price: "PKR 25,000/mo",
                  perk: "0% Fee + Bulk Factory Portal",
                },
              ].map((pl) => (
                <div
                  key={pl.tier}
                  className="sg-ai-panel p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 flex flex-col justify-between"
                >
                  <div>
                    <b className="text-indigo-300 block">{pl.name}</b>
                    <p className="text-base font-extrabold text-white mt-1"> {pl.price}
                    </p>
                    <span className="text-[11px] text-slate-400 block mt-1"> {pl.perk}
                    </span>
                  </div>
                  <button
                    type="button" onClick={() => handleSubscribeVip(pl.tier)}
                    className="w-full py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-[11px] cursor-pointer"
                  > Activate Plan →
                  </button>
                </div> ))}
            </div>

            <div className="pt-2">
              <span className="text-xs font-bold text-slate-400 block mb-2"> VIP 2-Hour Early Access Lots ({vipFeed.length}):
              </span> {vipFeed.length === 0 ? (
                <p className="text-xs text-slate-500"> Is waqt tamam lots general public ke liye open hain.
                </p> ) : (
                vipFeed.slice(0, 3).map((v) => (
                  <div
                    key={v._id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex justify-between mb-1.5"
                  >
                    <span className="text-white font-bold">{v.title}</span>
                    <b className="text-emerald-400"> PKR {Number(v.askingClearancePrice).toLocaleString()}
                    </b>
                  </div> ))
              )}
            </div>
          </div>

          <div className="lg:col-span-6 p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> 24/7 AI Auto-Buy Sniper Bot (1-Second Auto Cash-Bid)
            </h3>
            <p className="text-xs text-slate-400"> Jaise hi aap ke set kiye hue discount (`45%+ Off`) par koi naya maal post hoga, Sniper Bot sote hue bhi 1 second mein aap ki taraf se boli laga dega!
            </p>
            <form onSubmit={handleSaveSniperRule} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1"> Target Category
                  </label>
                  <select
                    value={sniperForm.category}
                    onChange={(e) => setSniperForm({ ...sniperForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  >
                    <option value="Grocery_FMCG">Grocery & FMCG</option>
                    <option value="Cosmetics">Cosmetics</option>
                    <option value="Garments">Garments</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Medical">Medical</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1"> Min Discount % (10–90%)
                  </label>
                  <input
                    type="number" min="10" max="90" value={sniperForm.minDiscountPercent}
                    onChange={(e) => setSniperForm({
                        ...sniperForm,
                        minDiscountPercent: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-extrabold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1"> Max Auto-Bid Budget (PKR)
                </label>
                <input
                  type="number" min="5000" value={sniperForm.maxBudgetPKR}
                  onChange={(e) => setSniperForm({
                      ...sniperForm,
                      maxBudgetPKR: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-extrabold"
                />
              </div>
              <button
                type="submit" className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold cursor-pointer"
              > Activate 24/7 AI Sniper Bot Rule →
              </button>
            </form> {sniperRules.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <b className="text-indigo-300 block"> Active Sniper Rules ({sniperRules.length}):
                </b> {sniperRules.map((r, idx) => (
                  <div key={idx} className="flex justify-between text-slate-300">
                    <span> {r.category} • {r.minDiscountPercent}%+ Off
                    </span>
                    <b className="text-emerald-400"> Max PKR {Number(r.maxBudgetPKR).toLocaleString()}
                    </b>
                  </div> ))}
              </div> )}
          </div>
        </div> )}

      {subTab === "ai_triangle" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> AI Liquidation Fair-Price Predictor
            </h3>
            <form onSubmit={handlePredictAiPrice} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1"> Original Wholesale Value (PKR)
                  </label>
                  <input
                    type="number" value={aiPriceForm.originalWholesaleValue}
                    onChange={(e) => setAiPriceForm({
                        ...aiPriceForm,
                        originalWholesaleValue: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1"> Days Left Until Expiry
                  </label>
                  <input
                    type="number" value={aiPriceForm.daysLeftUntilExpiry}
                    onChange={(e) => setAiPriceForm({
                        ...aiPriceForm,
                        daysLeftUntilExpiry: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 font-bold"
                  />
                </div>
              </div>
              <button
                type="submit" className="w-full py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold cursor-pointer"
              > Predict Optimal Clearance Price & Sell Probability →
              </button>
            </form> {aiPricePrediction && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-indigo-500/40 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400"> AI Recommended Asking Price:
                  </span>
                  <b className="text-base font-extrabold text-emerald-400"> PKR{" "}
                    {Number(
                      aiPricePrediction.recommendedAskingClearancePricePKR || 0
                    ).toLocaleString()}
                  </b>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">80% Fair-Bid Floor:</span>
                  <b className="text-amber-400"> PKR{" "}
                    {Number(
                      aiPricePrediction.recommended80PercentBidFloorPKR || 0
                    ).toLocaleString()}
                  </b>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">48h Sell-Out Probability:</span>
                  <b className="text-indigo-300"> {aiPricePrediction.estimated48hSellOutProbability}
                  </b>
                </div>
              </div> )}
          </div>

          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Circular 3-Way Triangular Barter Ring (`Shop A → B → C → A`)
            </h3>
            <p className="text-xs text-slate-400"> Apne Godam ki lot select kar ke AI Buyer Matchmaker aur 3-Dukan Circular Barter Loop dhoondein:
            </p>
            <div className="flex gap-2">
              <select
                value={selectedLotId}
                onChange={(e) => setSelectedLotId(e.target.value)}
                className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              > {myLots.map((l) => (
                  <option key={l._id} value={l._id}> {l.title} (PKR {Number(l.askingClearancePrice).toLocaleString()})
                  </option> ))}
              </select>
              <button
                type="button" onClick={handleRunAiMatchAndTriangle}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
              > Find 3-Way Rings
              </button>
            </div> {triangularRings && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2">
                <b className="text-emerald-400 block"> Circular 3-Way Barter Graph Scanned (
                  {triangularRings.triangularRingsFoundCount || 0} Rings Found)
                </b>
                <p className="text-slate-400"> {triangularRings.explanation ||
                    "Graph engine checks all active lots where Shop A gives to B, B gives to C, and C gives to A."}
                </p>
              </div> )}

            {aiMatchResult && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                <b className="text-indigo-300 block"> AI Matched Barter Candidates:{" "}
                  {aiMatchResult.recommendedBarterLots?.length || 0} Lots |
                  Matching Wanted Demands:{" "}
                  {aiMatchResult.matchingBuyerWantedRequests?.length || 0}
                </b>
              </div> )}
          </div>
        </div> )}

      {subTab === "credit_erp" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> B2B Trade Credit Score (`300 – 900`) & Murabaha Limit
            </h3> {creditReport ? (
              <div className="p-5 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-slate-400 block"> StockGo B2B Credit Score
                    </span>
                    <b className="text-3xl font-extrabold text-emerald-400"> {creditReport.creditScore} / 900
                    </b>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 font-extrabold"> {creditReport.creditTier}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-800">
                  <span className="text-slate-400"> 14-Day Halal Murabaha Credit Limit:
                  </span>
                  <b className="text-amber-400 text-sm"> PKR{" "}
                    {Number(
                      creditReport.estimatedTradeCreditLimitPKR || 0
                    ).toLocaleString()}
                  </b>
                </div>
              </div> ) : (
              <p className="text-xs text-slate-400"> Apna B2B Credit Score dekhne ke liye Login karein.
              </p> )}
          </div>

          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Preventive Store ERP Inventory Health Scanner
            </h3>
            <p className="text-xs text-slate-400"> 1-Click mein apne store ke stock ko scan karein aur dekhein konsa maal 30–60 din mein expire hone wala hai:
            </p>
            <button
              type="button" onClick={handleRunErpScan}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            > Run Live Store ERP Expiry Health Scan →
            </button> {erpReport && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30">
                  <span className="text-rose-300 block font-bold"> Critical Red
                  </span>
                  <b className="text-lg font-extrabold text-white"> {erpReport.redCriticalCount}
                  </b>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30">
                  <span className="text-amber-300 block font-bold"> Slow Yellow
                  </span>
                  <b className="text-lg font-extrabold text-white"> {erpReport.yellowSlowMoverCount}
                  </b>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30">
                  <span className="text-emerald-300 block font-bold"> Safe Green
                  </span>
                  <b className="text-lg font-extrabold text-white"> {erpReport.greenHealthyCount}
                  </b>
                </div>
              </div> )}
          </div>
        </div> )}

      {subTab === "factory_qr" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Corporate Brand / Factory Direct Outlet & Batch Recall Buy-Back
            </h3>
            <form onSubmit={handleBrandRecall} className="flex gap-2 text-xs">
              <input
                type="text"required
                value={recallBatchNo}
                onChange={(e) => setRecallBatchNo(e.target.value)}
                placeholder="Batch Number for 85% Buy-Back Recall (e.g. BATCH-TP-101)..."className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <button
                type="submit" className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
              > Recall Batch
              </button>
            </form>
            <p className="text-xs text-slate-400"> Official Factory Outlet Lots Count: <b>{factoryFeed.length}</b>
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Mobile Camera QR Gate-Pass, Mandi Parcha & Batch Barcode Scanner
            </h3>
            <form onSubmit={handleQrBarcodeScan} className="flex gap-2 text-xs">
              <input
                type="text"required
                value={scannedInput}
                onChange={(e) => setScannedInput(e.target.value)}
                placeholder="Enter Gate-Pass (SG-GP-...), Parcha (SG-LOT-...) or Batch No..."className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
              <button
                type="submit" className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold cursor-pointer"
              > Scan Lookup
              </button>
            </form> {scanResult && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-emerald-500/30 text-xs">
                <b className="text-emerald-400 block"> {scanResult.scanType}: {scanResult.message}
                </b>
              </div> )}
          </div>
        </div> )}
    </section> );
}

