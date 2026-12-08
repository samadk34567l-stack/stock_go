import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { stockgoApi } from "../services/api";
import "./PakistanLocalMandiHub.css";

export default function PakistanLocalMandiHub({
  user,
  onRequireAuth,
  onOpenBidModal,
  showToast,
}) {
  const [searchParams] = useSearchParams();
  const [subTab, setSubTab] = useState("mela");
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (["mela", "schemes", "pallets", "coldchain", "logistics"].includes(tab)) setSubTab(tab);
  }, [searchParams]);
  const [myLots, setMyLots] = useState([]);
  const [selectedLotId, setSelectedLotId] = useState("");

  const [melaTypeFilter, setMelaTypeFilter] = useState("");
  const [melaDeals, setMelaDeals] = useState([]);
  const [enrollSeason, setEnrollSeason] = useState("Ramzan_Eid_Bachat_Mela");
  const [extraCut, setExtraCut] = useState(15);

  const [schemes, setSchemes] = useState([]);
  const [buyQty, setBuyQty] = useState(10);
  const [freeQty, setFreeQty] = useState(1);
  const [rebatePKR, setRebatePKR] = useState(2000);

  const [pallets, setPallets] = useState([]);
  const [palletTitle, setPalletTitle] = useState("");
  const [flatPrice, setFlatPrice] = useState(180000);

  const [coldLots, setColdLots] = useState([]);
  const [storageZone, setStorageZone] = useState("Chiller_2C_To_8C");
  const [tempCelsius, setTempCelsius] = useState(4);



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

  const loadSubTabData = async () => {
    try {
      if (subTab === "mela") {
        const res = await stockgoApi.getSeasonalMelaFeed(melaTypeFilter);
        setMelaDeals(res.seasonalMelaDeals || []);
      } else if (subTab === "schemes") {
        const res = await stockgoApi.getActiveMandiSchemesFeed();
        setSchemes(res.activeMandiSchemes || []);
      } else if (subTab === "pallets") {
        const res = await stockgoApi.getGodamSafaiPalletsFeed();
        setPallets(res.godamSafaiPallets || []);
      } else if (subTab === "coldchain") {
        const res = await stockgoApi.getColdChainVerifiedLots();
        setColdLots(res.coldChainLots || []);
      }
    } catch (err) {
      showToast(err.message, true);
    }
  };

  useEffect(() => {
    loadSubTabData();
  }, [subTab, melaTypeFilter]);

  const ensureAuthAndLot = () => {
    if (!user) {
      showToast("Yeh kaam karne ke liye pehle Login karein!", true);
      onRequireAuth();
      return false;
    }
    if (!selectedLotId) {
      showToast("Pehle apne Godam mein kam az kam 1 Active Lot post karein!", true);
      return false;
    }
    return true;
  };

  const handleEnrollMela = async (e) => {
    e.preventDefault();
    if (!ensureAuthAndLot()) return;
    try {
      const res = await stockgoApi.enrollLotInSeasonalMela(selectedLotId, {
        seasonType: enrollSeason,
        extraMelaDiscountPercent: Number(extraCut),
      });
      showToast(` ${res.message}`);
      loadSubTabData();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleAttachScheme = async (e) => {
    e.preventDefault();
    if (!ensureAuthAndLot()) return;
    try {
      const res = await stockgoApi.attachBonusCartonScheme(selectedLotId, {
        buyCartonsQty: Number(buyQty),
        freeBonusCartonsQty: Number(freeQty),
        extraCashRebatePKR: Number(rebatePKR),
      });
      showToast(` ${res.message}`);
      loadSubTabData();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleCreatePallet = async (e) => {
    e.preventDefault();
    if (!ensureAuthAndLot()) return;
    try {
      const res = await stockgoApi.createGodamSafaiMixedPallet(selectedLotId, {
        palletTitle: palletTitle.trim() || undefined,
        flatGodamSafaiPricePKR: Number(flatPrice),
      });
      showToast(` ${res.message}`);
      loadSubTabData();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };

  const handleCertifyColdChain = async (e) => {
    e.preventDefault();
    if (!ensureAuthAndLot()) return;
    try {
      const res = await stockgoApi.certifyColdChainLot(selectedLotId, {
        storageZoneType: storageZone,
        currentRecordedTempCelsius: Number(tempCelsius),
        has24HourGeneratorBackup: true,
        includesIcePackThermocolBox: true,
      });
      showToast(` ${res.message}`);
      loadSubTabData();
    } catch (err) {
      showToast(` ${err.message}`, true);
    }
  };



  const subTabs = [
    { id: "mela", label: "Seasonal Bachat Mela" },
    { id: "schemes", label: "10+1 Bonus Carton Schemes" },
    { id: "pallets", label: "Godam Safai Mixed Pallets" },
    { id: "coldchain", label: "Cold-Chain Chiller Vault" },
  ];

  return (
    <section className="space-y-6">
      <div className="sg-mandi-hub-hero p-6 sm:p-8 rounded-3xl border border-emerald-500/30 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"> Pakistan Local Wholesale Mandi Special Ecosystem
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2"> Jodia Bazaar • Akbari Mandi • Shah Alam • Bolton & Katchi Gali Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1"> Ramzan/Eid Bachat Mela, 10+1 Free Carton Schemes, Godam Safai Mixed Pallets aur Cold-Chain Chiller Vault.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2"> {subTabs.map((st) => (
            <button
              key={st.id}
              type="button" onClick={() => setSubTab(st.id)}
              className={`sg-mandi-subtab px-4 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer ${
                subTab === st.id
                  ? "bg-emerald-500 text-slate-950 shadow-lg"
                  : "bg-slate-950/80 text-slate-300 border border-slate-800 hover:text-white"
              }`}
            > {st.label}
            </button> ))}
        </div>
      </div> {user && myLots.length > 0 && subTab !== "logistics" && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-emerald-300"> Aap Ke Godam Ki Active Lot Select Karein (Enroll / Tag Karne Ke Liye):
          </span>
          <select
            value={selectedLotId}
            onChange={(e) => setSelectedLotId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-950 border border-emerald-500/40 text-white font-bold"
          > {myLots.map((l) => (
              <option key={l._id} value={l._id}> {l.title} ({l.availableCartons} Ctns • PKR{" "}
                {Number(l.askingClearancePrice).toLocaleString()})
              </option> ))}
          </select>
        </div> )}

      {subTab === "mela" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleEnrollMela}
            className="lg:col-span-4 p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4"
          >
            <h3 className="text-base font-extrabold text-white"> Apni Lot Seasonal Mela Mein Lagayein
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5"> Festival / Season Chunein
              </label>
              <select
                value={enrollSeason}
                onChange={(e) => setEnrollSeason(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="Ramzan_Eid_Bachat_Mela"> Ramzan & Eid Bachat Mela
                </option>
                <option value="End_Of_Summer_Clearance"> End Of Summer Clearance
                </option>
                <option value="End_Of_Winter_Clearance"> End Of Winter Clearance
                </option>
                <option value="Shaadi_Festival_Bulk_Sale"> Shaadi & Festival Bulk Sale
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5"> Extra Mela Discount Cut (5% – 40%)
              </label>
              <input
                type="number" min="5" max="40" value={extraCut}
                onChange={(e) => setExtraCut(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-emerald-400"
              />
            </div>
            <button
              type="submit" className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            > Lot Seasonal Mela Mein Shamil Karein →
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-white"> Active Seasonal Mela Clearance Lots ({melaDeals.length})
              </h3>
              <select
                value={melaTypeFilter}
                onChange={(e) => setMelaTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
              >
                <option value="">All Seasonal Melas</option>
                <option value="Ramzan_Eid_Bachat_Mela">Ramzan & Eid Mela</option>
                <option value="End_Of_Summer_Clearance">Summer Clearance</option>
                <option value="End_Of_Winter_Clearance">Winter Clearance</option>
                <option value="Shaadi_Festival_Bulk_Sale">Shaadi Bulk Sale</option>
              </select>
            </div> {melaDeals.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400"> Is Mela mein abhi koi lot enroll nahi hui. Left form se apni lot enroll karein!
              </div> ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"> {melaDeals.map((m) => (
                  <div
                    key={m._id}
                    className="sg-mandi-feature-card p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500/20 text-emerald-300"> {m.seasonType}
                      </span>
                      <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-500 text-slate-950"> Extra {m.extraMelaDiscountPercent}% OFF
                      </span>
                    </div>
                    <h4 className="text-base font-extrabold text-white"> {m.listing?.title || "Seasonal Mela Lot"}
                    </h4>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                      <span> {m.listing?.availableCartons || 0} Cartons</span>
                      <b className="text-base font-extrabold text-emerald-400"> Mela Price: PKR {Number(m.melaSpecialPricePKR).toLocaleString()}
                      </b>
                    </div> {m.listing && onOpenBidModal && (
                      <button
                        type="button" onClick={() => onOpenBidModal(m.listing)}
                        className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-xs cursor-pointer"
                      > Mela Rate Par Boli Lagayein →
                      </button> )}
                  </div> ))}
              </div> )}
          </div>
        </div> )}

      {subTab === "schemes" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAttachScheme}
            className="lg:col-span-4 p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4"
          >
            <h3 className="text-base font-extrabold text-white"> "10 Pe 1 Carton Free"Trade Scheme Lagayein
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1"> Kitne Carton Khareedne Par?
                </label>
                <input
                  type="number" min="2" value={buyQty}
                  onChange={(e) => setBuyQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1"> Kitne Carton Mufat (Free)?
                </label>
                <input
                  type="number" min="1" value={freeQty}
                  onChange={(e) => setFreeQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-emerald-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1"> Extra Dukan Kiraya Cash Bonus (PKR)
              </label>
              <input
                type="number" min="0" value={rebatePKR}
                onChange={(e) => setRebatePKR(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-amber-400"
              />
            </div>
            <button
              type="submit" className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs cursor-pointer"
            > Lot Par Mandi Trade Scheme Activate Karein →
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Active Mandi Bonus Carton Schemes ({schemes.length})
            </h3> {schemes.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400"> Abhi koi Bonus Carton Scheme active nahi hai.
              </div> ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"> {schemes.map((sc) => (
                  <div
                    key={sc._id}
                    className="sg-mandi-feature-card p-5 rounded-3xl bg-slate-900 border border-amber-500/30 space-y-3"
                  >
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500 text-slate-950 inline-block"> {sc.schemeTitle}
                    </span>
                    <h4 className="text-base font-extrabold text-white"> {sc.listing?.title || "Wholesale Scheme Lot"}
                    </h4>
                    <p className="text-xs text-slate-400"> Available: {sc.listing?.availableCartons || 0} Cartons • Asking PKR{" "}
                      {Number(sc.listing?.askingClearancePrice || 0).toLocaleString()}
                    </p>
                  </div> ))}
              </div> )}
          </div>
        </div> )}

      {subTab === "pallets" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreatePallet}
            className="lg:col-span-4 p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4"
          >
            <h3 className="text-base font-extrabold text-white"> "Godam Safai"Mixed-Item Mega Pallet Banayein
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1"> Mixed Pallet Title
              </label>
              <input
                type="text" value={palletTitle}
                onChange={(e) => setPalletTitle(e.target.value)}
                placeholder="maslan: 60 Mixed Cartons Kiryana & Cosmetics"className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1"> Flat Godam Safai Price (PKR)
              </label>
              <input
                type="number" min="1000" value={flatPrice}
                onChange={(e) => setFlatPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-emerald-400"
              />
            </div>
            <button
              type="submit" className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            > Mixed Pallet Publish Karein →
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Active Godam Safai Mixed Pallets ({pallets.length})
            </h3> {pallets.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400"> Abhi koi Mixed Pallet mojood nahi hai.
              </div> ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"> {pallets.map((pl) => (
                  <div
                    key={pl._id}
                    className="sg-mandi-feature-card p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3"
                  >
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-purple-500/20 text-purple-300"> {pl.totalMixedCartons} Mixed Cartons Bundle • {pl.city}
                    </span>
                    <h4 className="text-base font-extrabold text-white"> {pl.palletTitle}
                    </h4>
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-400 line-through"> Asli: PKR {Number(pl.combinedOriginalValuePKR).toLocaleString()}
                      </span>
                      <b className="text-base font-extrabold text-emerald-400"> Flat: PKR {Number(pl.flatGodamSafaiPricePKR).toLocaleString()}
                      </b>
                    </div>
                  </div> ))}
              </div> )}
          </div>
        </div> )}

      {subTab === "coldchain" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCertifyColdChain}
            className="lg:col-span-4 p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4"
          >
            <h3 className="text-base font-extrabold text-white"> Cold-Chain & Chiller Temperature Verify Karein
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1"> Chiller / Freezer Zone
              </label>
              <select
                value={storageZone}
                onChange={(e) => setStorageZone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="Chiller_2C_To_8C"> Chiller (2°C to 8°C — Pharma / Dairy / Chocolates)
                </option>
                <option value="Cool_Room_15C"> Cool Room (15°C — Confectionery / Beverages)
                </option>
                <option value="Deep_Freezer_Minus18C"> Deep Freezer (-18°C — Frozen Food)
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1"> Current Recorded Temperature (°C)
              </label>
              <input
                type="number" value={tempCelsius}
                onChange={(e) => setTempCelsius(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-sky-400"
              />
            </div>
            <button
              type="submit" className="w-full py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs cursor-pointer"
            > Cold-Chain & 24h Generator Badge Lagayein →
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            <h3 className="text-lg font-extrabold text-white"> Verified Cold-Chain & Chiller Stock Lots ({coldLots.length})
            </h3> {coldLots.length === 0 ? (
              <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400"> Abhi koi Cold-Chain verified lot mojood nahi hai.
              </div> ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"> {coldLots.map((cl) => (
                  <div
                    key={cl._id}
                    className="sg-mandi-feature-card p-5 rounded-3xl bg-slate-900 border border-sky-500/30 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-sky-500/20 text-sky-300"> {cl.storageZoneType} ({cl.currentRecordedTempCelsius}°C)
                      </span>
                      <span className="text-[11px] font-bold text-emerald-400"> 24h Generator + Ice-Box
                      </span>
                    </div>
                    <h4 className="text-base font-extrabold text-white"> {cl.listing?.title || "Cold-Chain Lot"}
                    </h4>
                    <p className="text-xs text-slate-400"> {cl.listing?.availableCartons || 0} Cartons • PKR{" "}
                      {Number(cl.listing?.askingClearancePrice || 0).toLocaleString()}
                    </p>
                  </div> ))}
              </div> )}
          </div>
        </div> )}

    </section> );
}

