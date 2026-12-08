import React, { useState } from "react";
import { stockgoApi } from "../services/api";
import "./PostLotForm.css";

export default function PostLotForm({ onSuccess, onCancel, showToast }) {
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState([]);
  const [form, setForm] = useState({
    title: "",
    category: "Grocery_FMCG",
    stockType: "Near_Expiry",
    conditionGrade: "Grade_A_Sealed",
    batchNumber: "",
    expiryDate: "",
    totalCartons: 50,
    originalWholesaleValue: 250000,
    askingClearancePrice: 150000,
    allowPartialLot: true,
    minOrderCartons: 5,
    acceptsBarter: true,
    preferredBarterNotes: "",
  });

  const orig = Number(form.originalWholesaleValue || 0);
  const asking = Number(form.askingClearancePrice || 0);
  const cartons = Math.max(1, Number(form.totalCartons || 1));
  const discountPct =
    orig > 0 && asking > 0 && asking < orig
      ? Math.round(((orig - asking) / orig) * 100)
      : 0;
  const floorPrice = Math.round(asking * 0.8);
  const perCartonRate = Math.round(asking / cartons);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v) !== "") {
          fd.append(k, v);
        }
      });
      if (files.length > 0) {
        const uploaded = await stockgoApi.uploadMultipleImages(files);
        (uploaded.imageUrls || []).forEach((url) => fd.append("liveBatchImages", url));
      }

      const res = await stockgoApi.createListing(fd);
      showToast(` ${res.message}`);
      onSuccess();
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto">
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl space-y-6">
        <div className="border-b border-slate-800 pb-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400"> Smart Batch Listing Engine
            </span>
            <h2 className="text-2xl font-extrabold text-white mt-1"> Naya Dead-Stock Ya Near-Expiry Lot Lagayein
            </h2>
            <p className="text-xs text-slate-400 mt-0.5"> 15-Day Expiry Safety Guard aur 80% Fair-Bid Floor Lock khudkar lag jayega.
            </p>
          </div>
          <button
            type="button" onClick={onCancel}
            className="px-3.5 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
          > ← Wapas Mandi Feed
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Maal / Product Lot Ka Title *
              </label>
              <input
                type="text"required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="maslan: Tapal Danedar 95g Family Pack — 80 Master Cartons"className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Grocery_FMCG">Grocery & FMCG</option>
                <option value="Cosmetics">Cosmetics & Personal Care</option>
                <option value="Garments">Garments & Textile</option>
                <option value="Electronics">Electronics</option>
                <option value="Medical">Medical (Requires Drug License)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Stock Ki Qisam (Stock Type) *
              </label>
              <select
                value={form.stockType}
                onChange={(e) => setForm({ ...form, stockType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Near_Expiry">Near-Expiry Stock (16+ din baqi)</option>
                <option value="Dead_Stock">Slow-Moving / Dead-Stock</option>
                <option value="Factory_Damaged_Seconds">Factory B-Grade / Seconds</option>
                <option value="Ecommerce_Return_Stock">E-Commerce Returns</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Condition Grade *
              </label>
              <select
                value={form.conditionGrade}
                onChange={(e) => setForm({ ...form, conditionGrade: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Grade_A_Sealed">Grade A — 100% Sealed Pin-Pack</option>
                <option value="Grade_B_Minor_Box_Damage">Grade B — Outer Carton Daba / Inside Safe</option>
                <option value="Grade_C_Factory_Defect_OpenBox">Grade C — Open-Box / Factory B-Pair</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Printed Batch Number *
              </label>
              <input
                type="text"required
                value={form.batchNumber}
                onChange={(e) => setForm({ ...form, batchNumber: e.target.value })
                }
                placeholder="BATCH-KHI-2026-88" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white uppercase focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Expiry Date (Near-Expiry Ke Liye Lazmi)
              </label>
              <input
                type="date" value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Total Master Cartons *
              </label>
              <input
                type="number" min="1"required
                value={form.totalCartons}
                onChange={(e) => setForm({ ...form, totalCartons: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Asli Wholesale Value (Total Lot PKR) *
              </label>
              <input
                type="number" min="100"required
                value={form.originalWholesaleValue}
                onChange={(e) => setForm({ ...form, originalWholesaleValue: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Aap Ki Clearance Asking Price (Total PKR) *
              </label>
              <input
                type="number" min="50"required
                value={form.askingClearancePrice}
                onChange={(e) => setForm({ ...form, askingClearancePrice: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300"> Live Hisab: <b>{discountPct}% Discount</b> • Per Carton:{" "}
            <b>PKR {perCartonRate.toLocaleString()}</b> • 80% Fair-Bid Floor Lock:{" "}
            <b>PKR {floorPrice.toLocaleString()}</b>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                <input
                  type="checkbox"checked={form.allowPartialLot}
                  onChange={(e) => setForm({ ...form, allowPartialLot: e.target.checked })
                  }
                  className="accent-emerald-500 rounded"
                />
                <span> Split-Lot / Partial Cartons Allow Karein</span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Min Order (MOQ):</span>
                <input
                  type="number" min="1" value={form.minOrderCartons}
                  onChange={(e) => setForm({ ...form, minOrderCartons: e.target.value })
                  }
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                <input
                  type="checkbox"checked={form.acceptsBarter}
                  onChange={(e) => setForm({ ...form, acceptsBarter: e.target.checked })
                  }
                  className="accent-emerald-500 rounded"
                />
                <span> Smart Barter Swap Qabool Hai</span>
              </label>
              <input
                type="text" value={form.preferredBarterNotes}
                onChange={(e) => setForm({ ...form, preferredBarterNotes: e.target.value })
                }
                placeholder="Barter mein kya chahiye? (e.g. Cooking Oil, Soap)"className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Carton & Batch Photos (Up to 5 Photos via Multer/Cloudinary)
            </label>
            <input
              type="file"accept="image/*"multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-500/20 file:text-emerald-300 hover:file:bg-emerald-500/30 bg-slate-950 border border-slate-800 rounded-xl p-1.5"
            />
          </div>

          <button
            type="submit" disabled={submitting}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/20 cursor-pointer"
          > {submitting
              ? "Publishing Lot to MongoDB Atlas..."
              : "Wholesale Lot Marketplace Par Live Karein →"}
          </button>
        </form>
      </div>
    </section> );
}

