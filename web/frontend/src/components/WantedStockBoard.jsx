import React, { useState, useEffect } from "react";
import { stockgoApi } from "../services/api";
import "./WantedStockBoard.css";

export default function WantedStockBoard({ user, onRequireAuth, showToast }) {
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [filterCity, setFilterCity] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const [form, setForm] = useState({
    title: "",
    category: "Grocery_FMCG",
    neededCartons: 30,
    maxBudgetPKR: 90000,
    acceptsNearExpiry: true,
  });

  const loadBoard = async () => {
    setLoading(true);
    try {
      const res = await stockgoApi.getWantedStockBoard({
        city: filterCity,
        category: filterCategory,
      });
      setDemands(res.wantedDemands || []);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
  }, [filterCity, filterCategory]);

  const handlePostDemand = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast("Apni Stock Demand post karne ke liye pehle Login karein!", true);
      onRequireAuth();
      return;
    }
    setSubmitting(true);
    try {
      const res = await stockgoApi.postWantedStockRequest({
        ...form,
        neededCartons: Number(form.neededCartons),
        maxBudgetPKR: Number(form.maxBudgetPKR),
      });
      showToast(` ${res.message}`);
      setForm({ ...form, title: "" });
      loadBoard();
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="sg-wanted-hero p-6 sm:p-8 rounded-3xl border border-purple-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-purple-500/20 text-purple-300 border border-purple-500/40"> Reverse Marketplace ("Mujhe Yeh Maal Chahiye"Demand Board)
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-2"> Buyer Wanted Stock Board & Local Seller Alerts
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1"> Jo maal aap ko saste rate par chahiye yahan likhein — aap ke sheher ke tamam matching Wholesale Sellers ko foran Bell Alert chala jayega!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-lg font-extrabold text-white"> Apni Stock Zaroorat (Wanted Post) Lagayein
          </h2>

          <form onSubmit={handlePostDemand} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Konsa Maal Chahiye? (Product Title) *
              </label>
              <input
                type="text"required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="maslan: Nestlè MilkPak ya Tapal Tea 50 Cartons Chahiye"className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
              >
                <option value="Grocery_FMCG">Grocery & FMCG</option>
                <option value="Cosmetics">Cosmetics & Personal Care</option>
                <option value="Garments">Garments & Textile</option>
                <option value="Electronics">Electronics</option>
                <option value="Medical">Medical (Requires Drug License)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Kitne Cartons? *
                </label>
                <input
                  type="number" min="1"required
                  value={form.neededCartons}
                  onChange={(e) => setForm({ ...form, neededCartons: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Max Budget (PKR) *
                </label>
                <input
                  type="number" min="500"required
                  value={form.maxBudgetPKR}
                  onChange={(e) => setForm({ ...form, maxBudgetPKR: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-extrabold text-emerald-400"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer">
              <input
                type="checkbox"checked={form.acceptsNearExpiry}
                onChange={(e) => setForm({ ...form, acceptsNearExpiry: e.target.checked })
                }
                className="accent-purple-500 rounded"
              />
              <span>⏳ Near-Expiry (1–3 Months Left) Maal Bhi Chalega</span>
            </label>

            <button
              type="submit" disabled={submitting}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white font-extrabold text-xs shadow-lg cursor-pointer"
            > {submitting
                ? "Alerting Local Sellers..."
                : "Wanted Demand Post Karein & Sellers Ko Alert Bhejein →"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-extrabold text-white"> Live Buyer Demands ({demands.length})
            </span>
            <div className="flex items-center gap-2">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="">All Categories</option>
                <option value="Grocery_FMCG">Grocery & FMCG</option>
                <option value="Cosmetics">Cosmetics</option>
                <option value="Garments">Garments</option>
                <option value="Electronics">Electronics</option>
                <option value="Medical">Medical</option>
              </select>
              <select
                value={filterCity}
                onChange={(e) => setFilterCity(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="">All Cities</option>
                <option value="Karachi">Karachi</option>
                <option value="Lahore">Lahore</option>
                <option value="Faisalabad">Faisalabad</option>
                <option value="Rawalpindi">Rawalpindi</option>
              </select>
            </div>
          </div> {loading ? (
            <div className="py-10 text-center text-slate-400 text-xs"> Loading Wanted Stock Demands...
            </div> ) : demands.length === 0 ? (
            <div className="p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-400"> Abhi koi Wanted Stock Demand post nahi hui. Left form se pehli Demand lagayein!
            </div> ) : (
            <div className="space-y-3"> {demands.map((d) => (
                <div
                  key={d.demandId}
                  className="sg-wanted-card p-5 rounded-3xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/20 text-purple-300 border border-purple-500/40"> {d.category}
                      </span> {d.acceptsNearExpiry && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300"> Near-Expiry OK
                        </span> )}
                    </div>
                    <h3 className="text-base font-extrabold text-white"> {d.title}
                    </h3>
                    <p className="text-xs text-slate-400"> {d.maskedBuyerInfo?.displayTitle} • ⭐{" "}
                      {d.maskedBuyerInfo?.ratingAverage}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-right shrink-0">
                    <span className="text-xs text-slate-400 block"> {d.neededCartons} Cartons Needed
                    </span>
                    <span className="text-lg font-extrabold text-emerald-400"> Budget: PKR {Number(d.maxBudgetPKR).toLocaleString()}
                    </span>
                  </div>
                </div> ))}
            </div> )}
        </div>
      </div>
    </section> );
}

