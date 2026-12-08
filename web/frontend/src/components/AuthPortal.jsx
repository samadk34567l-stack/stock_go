import React, { useState } from "react";
import { stockgoApi } from "../services/api";
import "./AuthPortal.css";

export default function AuthPortal({
  user,
  initialMode = "login",
  initialAccountType = "verified_shopkeeper",
  onAuthSuccess,
  onLogout,
  onSwitchTab,
  showToast,
}) {
  const [mode, setMode] = useState(initialMode === "signup" ? "signup" : "login");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const [loginData, setLoginData] = useState({ identifier: "", password: "" });
  const [kycFile, setKycFile] = useState(null);
  const [regData, setRegData] = useState({
    ownerName: "",
    phone: "",
    email: "",
    password: "",
    shopName: "",
    shopCategory: "Grocery_FMCG",
    city: "Karachi",
    area: "",
    fullAddress: "",
    hasDrugLicense: false,
    referralCode: "",
    accountType: initialAccountType,
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await stockgoApi.loginShop(
        loginData.identifier.trim(),
        loginData.password
      );
      onAuthSuccess(res.token, res.user, res.message);
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(regData).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v) !== "") {
          fd.append(k, v);
        }
      });
      if (kycFile) {
        fd.append("kycDocumentImage", kycFile);
      } else {
        fd.append(
          "kycDocumentImage",
          "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg"
        );
      }

      const res = await stockgoApi.registerShop(fd);
      onAuthSuccess(
        res.token,
        res.user,
        `${res.message} (Referral Code: ${res.yourReferralCode})`
      );
    } catch (err) {
      showToast(` ${err.message}`, true);
    } finally {
      setLoading(false);
    }
  };

  if (user && user.role === "admin") {
    return (
      <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-3xl bg-white border-2 border-emerald-600 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-700 sg-btn-white-text">
              SUPER ADMIN SESSION ACTIVE
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 mt-2">
              {user.ownerName} ({user.shopName})
            </h2>
            <p className="text-xs font-bold text-slate-500 mt-1">
              {user.email} | {user.phone} • Role: {user.role}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchTab("/admin-investor")}
              className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-extrabold sg-btn-white-text cursor-pointer"
            >
              Open Admin Control Center
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 border border-emerald-500/30 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"> Live MongoDB Atlas Connected Session
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"> KYC: {user.kycStatus || "Approved"}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-3"> {user.shopName}
            </h2>
            <p className="text-sm text-slate-400 mt-1"> {user.ownerName} • {user.area}, {user.city} ({user.fullAddress})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button" onClick={() => onSwitchTab("post")}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold cursor-pointer"
            > Naya Maal Post Karein
            </button>
            <button
              type="button" onClick={onLogout}
              className="px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-xs font-bold text-rose-300 border border-rose-500/30 cursor-pointer"
            > Logout
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-xs text-slate-400 font-medium"> StockGo Wallet Balance
            </span>
            <p className="text-xl font-extrabold text-emerald-400 mt-1"> PKR {Number(user.walletBalance || 0).toLocaleString()}
            </p>
            <span className="text-[11px] text-slate-500"> 1% + 1% Commission Wallet (Cash Spot Par)
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-xs text-slate-400 font-medium"> 1st Deal Commission Pass
            </span>
            <p className="text-xl font-extrabold text-teal-400 mt-1"> {user.hasFreeDealPass ? "100% FREE PASS" : "Used"}
            </p>
            <span className="text-[11px] text-slate-500"> Pehli deal par 0% platform fee
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-xs text-slate-400 font-medium"> Dukandar Referral Code
            </span>
            <p className="text-xl font-extrabold text-amber-400 mt-1"> {user.referralCode || "SG-PAK-786"}
            </p>
            <span className="text-[11px] text-slate-500"> Dost invite karne par PKR 500
            </span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-xs text-slate-400 font-medium"> Shop Category & Contact
            </span>
            <p className="text-base font-extrabold text-white mt-1.5"> {user.shopCategory}
            </p>
            <span className="text-[11px] text-slate-500"> {user.phone} | {user.email}
            </span>
          </div>
        </div>
      </div> );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-5 space-y-6">
        <div className="sg-auth-hero-card p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/stockgo-logo.svg" alt="StockGo Official Logo"className="w-14 h-14 rounded-2xl shadow-lg"
            />
            <div>
              <h3 className="text-xl font-extrabold text-white tracking-tight"> Stock<span className="text-emerald-400">Go</span> B2B Exchange
              </h3>
              <span className="text-[11px] font-bold text-slate-400"> Dead-Stock • Near-Expiry • Smart Barter
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"> Jodia Bazaar • Akbari Mandi • Shah Alam • Katchi Gali
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight"> Apni Dukan Ka Near-Expiry & Dead-Stock 48 Ghante Mein Cash Ya Barter Karein
          </h2>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed"> StockGo Pakistan ka pehla B2B Wholesale Exchange hai jahan Verified Dukandar, Distributors aur Factories bina dalal ke seedha maal bechte aur badalte hain.
          </p>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/50 p-1.5 gap-1.5">
            <button
              type="button" onClick={() => setMode("login")}
              className={
                mode === "login"
                  ? "py-3 px-4 rounded-2xl text-sm font-bold bg-emerald-500 text-slate-950 shadow-lg cursor-pointer"
                  : "py-3 px-4 rounded-2xl text-sm font-bold text-slate-300 hover:text-white cursor-pointer"
              }
            > Dukandar Login
            </button>
            <button
              type="button" onClick={() => setMode("signup")}
              className={
                mode === "signup"
                  ? "py-3 px-4 rounded-2xl text-sm font-bold bg-emerald-500 text-slate-950 shadow-lg cursor-pointer"
                  : "py-3 px-4 rounded-2xl text-sm font-bold text-slate-300 hover:text-white cursor-pointer"
              }
            > Nayi Dukan Signup (KYC)
            </button>
          </div>

          <div className="p-6 sm:p-8"> {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <h3 className="text-xl font-extrabold text-white"> Apne Dukan Account Mein Login Karein
                  </h3>
                  <p className="text-xs text-slate-400 mt-1"> Apna registered Email ya Mobile Phone Number (`0300...`) aur Password darj karein.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"> Email Ya Mobile Number *
                  </label>
                  <input
                    type="text"required
                    value={loginData.identifier}
                    onChange={(e) => setLoginData({ ...loginData, identifier: e.target.value })
                    }
                    placeholder="maslan: akram@jodiabazaar.pk ya 03001234567"className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"> Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })
                      }
                      placeholder="Apna password likhein"className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-emerald-500 pr-20"
                    />
                    <button
                      type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-400 px-2 py-1 cursor-pointer"
                    > {showPass ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit" disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm shadow-lg cursor-pointer"
                > {loading
                    ? "Checking Credentials in MongoDB..."
                    : "Dukan Dashboard Kholein →"}
                </button>
              </form> ) : (
              <form onSubmit={handleSignup} className="space-y-5">
                <div>
                  <h3 className="text-xl font-extrabold text-white"> Nayi Dukan / Wholesale Account Banayein
                  </h3>
                  <p className="text-xs text-slate-400 mt-1"> Tamam maloomat MongoDB Atlas mein save hongi aur aap ko foran Free Deal Pass milega.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Malik / Owner Ka Naam *
                    </label>
                    <input
                      type="text"required
                      value={regData.ownerName}
                      onChange={(e) => setRegData({ ...regData, ownerName: e.target.value })
                      }
                      placeholder="Haji Muhammad Akram"className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Mobile / WhatsApp No *
                    </label>
                    <input
                      type="text"required
                      value={regData.phone}
                      onChange={(e) => setRegData({ ...regData, phone: e.target.value })
                      }
                      placeholder="03001234567" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Email Address *
                    </label>
                    <input
                      type="email"required
                      value={regData.email}
                      onChange={(e) => setRegData({ ...regData, email: e.target.value })
                      }
                      placeholder="akram@jodiabazaar.pk"className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Password *
                    </label>
                    <input
                      type="password"required
                      minLength={6}
                      value={regData.password}
                      onChange={(e) => setRegData({ ...regData, password: e.target.value })
                      }
                      placeholder="Kam az kam 6 haroof"className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Dukan / Agency Ka Naam *
                    </label>
                    <input
                      type="text"required
                      value={regData.shopName}
                      onChange={(e) => setRegData({ ...regData, shopName: e.target.value })
                      }
                      placeholder="Al-Madina Wholesale Traders"className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Account Type *
                    </label>
                    <select value={regData.accountType} onChange={(e) => setRegData({ ...regData, accountType: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500">
                      <option value="verified_shopkeeper">Shopkeeper / Wholesaler / Factory</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Dukan Ki Category *
                    </label>
                    <select
                      value={regData.shopCategory}
                      onChange={(e) => setRegData({ ...regData, shopCategory: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Grocery_FMCG">Grocery & FMCG</option>
                      <option value="Medical">Medical & Pharma</option>
                      <option value="Cosmetics">Cosmetics & Care</option>
                      <option value="Garments">Garments & Textile</option>
                      <option value="Electronics">Electronics</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Sheher (City) *
                    </label>
                    <select
                      value={regData.city}
                      onChange={(e) => setRegData({ ...regData, city: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Karachi">Karachi</option>
                      <option value="Lahore">Lahore</option>
                      <option value="Faisalabad">Faisalabad</option>
                      <option value="Rawalpindi">Rawalpindi / Islamabad</option>
                      <option value="Multan">Multan</option>
                      <option value="Peshawar">Peshawar</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Bazaar / Mandi Area *
                    </label>
                    <input
                      type="text"
                      required
                      value={regData.area}
                      onChange={(e) => setRegData({ ...regData, area: e.target.value })
                      }
                      placeholder="Jodia Bazaar / Akbari Mandi"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Dukan / Godam Ka Mukammal Pata *
                  </label>
                  <input
                    type="text"
                    required
                    value={regData.fullAddress}
                    onChange={(e) => setRegData({ ...regData, fullAddress: e.target.value })
                    }
                    placeholder="Shop #14, Daryalal Street, Jodia Bazaar"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {regData.shopCategory === "Medical" && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={regData.hasDrugLicense}
                      onChange={(e) => setRegData({
                          ...regData,
                          hasDrugLicense: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-emerald-500 rounded"
                    />
                    <span className="text-xs text-amber-200 font-semibold"> Hamare Medical Store ke paas Valid DRAP Drug Sale License mojood hai
                    </span>
                  </div> )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Dukan Card / Bill / CNIC Photo (KYC)
                    </label>
                    <input
                      type="file"accept="image/*"onChange={(e) => setKycFile(e.target.files?.[0] || null)}
                      className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-500/20 file:text-emerald-300 bg-slate-950 border border-slate-800 rounded-xl p-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"> Referral Code (Optional)
                    </label>
                    <input
                      type="text" value={regData.referralCode}
                      onChange={(e) => setRegData({ ...regData, referralCode: e.target.value })
                      }
                      placeholder="SG-KAR-4821" className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white uppercase focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <button
                  type="submit" disabled={loading}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-sm shadow-lg cursor-pointer"
                > {loading
                    ? "Registering Shop in MongoDB Atlas..."
                    : "Dukan Register Karein & Free Deal Pass Payein →"}
                </button>
              </form> )}
          </div>
        </div>
      </div>
    </div> );
}

