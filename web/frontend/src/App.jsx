import React, { useState, useEffect, lazy, Suspense } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { stockgoApi } from "./services/api";
import WorkAreaNav from "./components/WorkAreaNav";
import TopBar from "./components/TopBar";
import MarketplaceFeed from "./components/MarketplaceFeed";
import PublicHome from "./components/PublicHome";
import RoleHome from "./components/RoleHome";
import { SgIcon } from "./components/SgIcons";
import "./App.css";

// Heavy routes/modals are code-split so the home marketplace stays light.
const LotDetailPage = lazy(() => import("./components/LotDetailPage"));
const TraderDashboard = lazy(() => import("./components/TraderDashboard"));
const PostLotForm = lazy(() => import("./components/PostLotForm"));
const MyGodamInventory = lazy(() => import("./components/MyGodamInventory"));
const AuthPortal = lazy(() => import("./components/AuthPortal"));
const CashBidAndBarterModal = lazy(() => import("./components/CashBidAndBarterModal"));
const ProposalsInbox = lazy(() => import("./components/ProposalsInbox"));
const EncryptedChatModal = lazy(() => import("./components/EncryptedChatModal"));
const WalletAndLedger = lazy(() => import("./components/WalletAndLedger"));
const GatePassAndHandoverModal = lazy(() => import("./components/GatePassAndHandoverModal"));
const LiveAuctionsBoard = lazy(() => import("./components/LiveAuctionsBoard"));
const SyndicatePoolModal = lazy(() => import("./components/SyndicatePoolModal"));
const WantedStockBoard = lazy(() => import("./components/WantedStockBoard"));
const PakistanLocalMandiHub = lazy(() => import("./components/PakistanLocalMandiHub"));
const AdminAndInvestorHub = lazy(() => import("./components/AdminAndInvestorHub"));
const EnterpriseSaasAndAiHub = lazy(() => import("./components/EnterpriseSaasAndAiHub"));
const KarachiAndMandiSpecialsHub = lazy(() => import("./components/KarachiAndMandiSpecialsHub"));
const EngagementHub = lazy(() => import("./components/EngagementHub"));
const BigFeaturesHub = lazy(() => import("./components/BigFeaturesHub"));
const AiDealAgentHub = lazy(() => import("./components/AiDealAgentHub"));
const ProFeaturesHub = lazy(() => import("./components/ProFeaturesHub"));
const SaleModesPage = lazy(() => import("./components/GapToolsPages").then((m) => ({ default: m.SaleModesPage })));
const ManifestClaimsPage = lazy(() => import("./components/GapToolsPages").then((m) => ({ default: m.ManifestClaimsPage })));
const WatchlistPage = lazy(() => import("./components/GapToolsPages").then((m) => ({ default: m.WatchlistPage })));
const DonationRoutesPage = lazy(() => import("./components/GapToolsPages").then((m) => ({ default: m.DonationRoutesPage })));
const PhotoDraftsPage = lazy(() => import("./components/GapToolsPages").then((m) => ({ default: m.PhotoDraftsPage })));
const NetTermsPage = lazy(() => import("./components/GapToolsPages").then((m) => ({ default: m.NetTermsPage })));

function RouteLoadingFallback() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading page" className="sg-route-loading">
      <div className="sg-skeleton" aria-hidden="true" />
      <div className="sg-skeleton" aria-hidden="true" />
      <span className="sg-sr-only">Loading page…</span>
    </div>
  );
}

function ModalLoadingFallback() {
  return (
    <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
      <div role="status" aria-live="polite" className="sg-modal-panel max-w-sm w-full rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-center">
        <p className="text-sm font-extrabold text-slate-900">Loading…</p>
        <p className="text-xs text-slate-500 mt-1">Please wait while this opens.</p>
      </div>
    </div>
  );
}

const TAB_TO_ROUTE_MAP = {
  feed: "/",
  marketplace: "/marketplace",
  dashboard: "/dashboard",
  mandi_hub: "/mandi-hub",
  port_specials: "/port-export-badges",
  ai_saas: "/ai-vip-factory",
  auctions: "/live-auctions",
  wanted: "/wanted-stock",
  proposals: "/proposals",
  wallet: "/wallet",
  post: "/post-lot",
  godam: "/my-godam",
  admin_investor: "/admin-investor",
  account: "/auth",
  engagement: "/engagement",
};

const PUBLIC_PATHS = new Set(["/", "/auth", "/login", "/signup"]);

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("stockgo_user") || "null");
    } catch {
      return null;
    }
  });
  const [serverOnline, setServerOnline] = useState(false);
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const [bidTargetLot, setBidTargetLot] = useState(null);
  const [syndicateTargetLot, setSyndicateTargetLot] = useState(null);
  const [activeChatProposalId, setActiveChatProposalId] = useState(null);
  const [activeGatePassProposalId, setActiveGatePassProposalId] = useState(null);
  const [sharedListings, setSharedListings] = useState([]);
  const [globalSearch, setGlobalSearch] = useState("");

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCodeInput, setQrCodeInput] = useState("");
  const [qrLookupResult, setQrLookupResult] = useState(null);

  const showToast = (message, isError = false) => {
    setToast({ message, isError });
  };

  const refreshSharedListings = () => {
    try {
      stockgoApi
        .getMarketplaceFeed({})
        .then((res) =>
          setSharedListings(Array.isArray(res?.listings) ? res.listings : [])
        )
        .catch(() => {});
    } catch {
      setSharedListings([]);
    }
  };

  useEffect(() => {
    stockgoApi
      .checkServerHealth()
      .then((h) =>
        setServerOnline(Boolean(h && h.success && (h.dbConnected ?? h.connected ?? true)))
      )
      .catch(() => setServerOnline(false));

    const savedToken = localStorage.getItem("stockgo_token");
    if (savedToken) {
      stockgoApi
        .getMe()
        .then((res) => {
          setUser(res.user);
          localStorage.setItem("stockgo_user", JSON.stringify(res.user));
          refreshSharedListings();
          if (res.user?.role === "admin") {
            navigate("/admin-investor", { replace: true });
          }
        })
        .catch(() => {
          localStorage.removeItem("stockgo_token");
          localStorage.removeItem("stockgo_user");
          setUser(null);
        });
    }
  }, []);

  const handleSwitchTab = (tabOrPath) => {
    if (user?.role === "admin") {
      if (tabOrPath === "/auth" || tabOrPath === "account") {
        navigate("/auth");
      } else if (typeof tabOrPath === "string" && tabOrPath.startsWith("/admin-investor")) {
        navigate(tabOrPath);
      } else {
        navigate("/admin-investor");
      }
      return;
    }

    const targetPath = tabOrPath?.startsWith("/")
      ? tabOrPath
      : TAB_TO_ROUTE_MAP[tabOrPath] || "/";
    const targetPathname = targetPath.split("?")[0];

    if (targetPathname === "/admin-investor") {
      showToast("Access Denied (403): Admin Dashboard par sirf Authorized Admin ko access hai!", true);
      navigate("/");
      return;
    }

    if (!user && !PUBLIC_PATHS.has(targetPathname)) {
      showToast("Pehle apne Dukan Account mein Login ya Signup karein!", true);
      navigate("/auth");
      return;
    }

    if (
      targetPathname === "/ai-vip-factory" ||
      targetPathname === "/port-export-badges"
    ) {
      refreshSharedListings();
    }
    navigate(targetPath);
  };

  const handleNavigateRoute = (path, tabId) => {
    handleSwitchTab(path || tabId);
  };

  const handleAuthSuccess = (token, userData, msg) => {
    localStorage.setItem("stockgo_token", token);
    localStorage.setItem("stockgo_user", JSON.stringify(userData));
    setUser(userData);
    refreshSharedListings();
    showToast(msg);
    if (userData?.role === "admin") {
      navigate("/admin-investor", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("stockgo_token");
    localStorage.removeItem("stockgo_user");
    setUser(null);
    showToast("Aap kamyabi se Logout ho gaye hain.");
    navigate("/", { replace: true });
  };

  const handleOpenLotDetail = (lot) => {
    if (lot?._id) navigate(`/lot/${lot._id}`);
  };

  const handleOpenBidModal = (lot) => {
    if (!user) {
      showToast("Cash Bid ya Barter Offer lagane ke liye pehle Login karein!", true);
      navigate("/auth");
      return;
    }
    setBidTargetLot(lot);
  };

  const handleOpenSyndicate = (lot) => {
    if (!user) {
      showToast("Committee Syndicate Pool mein hissa lene ke liye pehle Login karein!", true);
      navigate("/auth");
      return;
    }
    setSyndicateTargetLot(lot);
  };

  const handleOpenMunafa = async (lot) => {
    try {
      const res = await stockgoApi.calculateMunafa(lot._id, 24);
      setModal({
        type: "munafa",
        title: `Dukandar Munafa Calculator — ${lot.title}`,
        data: res,
      });
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleOpenParcha = async (lot) => {
    try {
      const res = await stockgoApi.generateMandiParcha(lot._id);
      setModal({
        type: "parcha",
        title: `WhatsApp Mandi Rate-Parcha (${res.parchaPoster.stockgoLotCode})`,
        data: res.parchaPoster,
      });
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleWatchLot = async (listingId) => {
    if (!user) {
      showToast("Watchlist aur Price-Drop Alert ke liye pehle Login karein!", true);
      navigate("/auth");
      return;
    }
    try {
      const res = await stockgoApi.toggleWatchLot(listingId);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleRunQrLookup = async (e) => {
    e.preventDefault();
    if (!qrCodeInput.trim()) return;
    try {
      const res = await stockgoApi.scanQrGatePassOrBatchBarcode(qrCodeInput.trim());
      setQrLookupResult(res);
      showToast(res.message || "QR / Barcode verified!");
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const marketplaceElement = (
    <MarketplaceFeed
      user={user}
      globalSearch={globalSearch}
      onSwitchTab={handleSwitchTab}
      onOpenLotDetail={handleOpenLotDetail}
      onOpenBidModal={handleOpenBidModal}
      onOpenSyndicate={handleOpenSyndicate}
      onOpenMunafa={handleOpenMunafa}
      onOpenParcha={handleOpenParcha}
      onWatchLot={handleWatchLot}
      showToast={showToast}
    />
  );

  const authElement = (
    <AuthPortal
      user={user}
      initialMode={location.pathname === "/signup" ? "signup" : "login"}
      initialAccountType="verified_shopkeeper"
      onAuthSuccess={handleAuthSuccess}
      onLogout={handleLogout}
      onSwitchTab={handleSwitchTab}
      showToast={showToast}
    />
  );

  const publicHomeElement = (
    <PublicHome
      onLogin={() => navigate("/login")}
      onSignup={() => navigate("/signup")}
    />
  );

  const roleHomeElement = (
    <>
      <RoleHome user={user} />
      {marketplaceElement}
    </>
  );

  const isAuthPage =
    !user &&
    (location.pathname === "/auth" ||
      location.pathname === "/login" ||
      location.pathname === "/signup");

  const isPublicPage = !user && PUBLIC_PATHS.has(location.pathname);

  return (
    <div className="sg-app-shell">
      <a href="#stockgo-main" className="sg-skip-link">Skip to main content</a>
      {!isPublicPage && (
        <TopBar
          user={user}
          globalSearch={globalSearch}
          onGlobalSearchChange={setGlobalSearch}
          onNavigateRoute={handleNavigateRoute}
          onLogout={handleLogout}
        />
      )}

      <div className={isPublicPage ? "" : "sg-shell-layout"}>
      {!isPublicPage && (
        <WorkAreaNav
          user={user}
          serverOnline={serverOnline}
          onNavigateRoute={handleNavigateRoute}
          onOpenQrScanner={() => {
            setQrLookupResult(null);
            setQrModalOpen(true);
          }}
        />
      )}
      <main
        id="stockgo-main"
        tabIndex={-1}
        className={`sg-app-main ${
          isAuthPage
            ? "min-h-screen flex flex-col justify-center max-w-6xl mx-auto px-4 sm:px-6 py-10"
            : ""}`}
      >
        {toast && (
          <div
            role={toast.isError ? "alert" : "status"}
            aria-live={toast.isError ? "assertive" : "polite"}
            className={`sg-toast-banner mb-5 p-3.5 rounded-xl border text-xs font-extrabold flex items-center justify-between ${
              toast.isError
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
              className="ml-4 cursor-pointer p-1"
            >
              <SgIcon name="x" size={14} />
            </button>
          </div>
        )}

        {user?.role === "admin" ? (
          <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route
              path="/admin-investor"
              element={<AdminAndInvestorHub user={user} globalSearch={globalSearch} showToast={showToast} />}
            />
            <Route path="/auth" element={authElement} />
            <Route path="*" element={<Navigate to="/admin-investor" replace />} />
          </Routes>
          </Suspense>
        ) : (
        <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          {!user ? (
            <>
              <Route path="/" element={publicHomeElement} />
              <Route path="/auth" element={authElement} />
              <Route path="/login" element={authElement} />
              <Route path="/signup" element={authElement} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </>
          ) : (
            <>
          <Route path="/" element={roleHomeElement} />
          <Route path="/marketplace" element={marketplaceElement} />

          <Route
            path="/lot/:id"
            element={
              <LotDetailPage
                listings={sharedListings}
                user={user}
                onRequireAuth={() => navigate("/auth")}
                onOpenParcha={handleOpenParcha}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/dashboard"
            element={<TraderDashboard user={user} showToast={showToast} />}
          />

          <Route
            path="/mandi-hub"
            element={
              <PakistanLocalMandiHub
                user={user}
                onRequireAuth={() => navigate("/auth")}
                onOpenBidModal={handleOpenBidModal}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/port-export-badges"
            element={
              <KarachiAndMandiSpecialsHub
                listings={sharedListings}
                onRefreshListings={refreshSharedListings}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/ai-vip-factory"
            element={
              <EnterpriseSaasAndAiHub
                user={user}
                listings={sharedListings}
                onRefreshListings={refreshSharedListings}
                onRequireAuth={() => navigate("/auth")}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/live-auctions"
            element={
              <LiveAuctionsBoard
                user={user}
                onRequireAuth={() => navigate("/auth")}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/wanted-stock"
            element={
              <WantedStockBoard
                user={user}
                onRequireAuth={() => navigate("/auth")}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/proposals"
            element={
              <ProposalsInbox
                onOpenChat={(propId) => setActiveChatProposalId(propId)}
                onOpenGatePass={(propId) => setActiveGatePassProposalId(propId)}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/wallet"
            element={
              <WalletAndLedger
                onBalanceUpdated={(newBal) =>
                  setUser((prev) =>
                    prev ? { ...prev, walletBalance: newBal } : prev
                  )
                }
                showToast={showToast}
              />
            }
          />

          <Route
            path="/post-lot"
            element={
              <PostLotForm
                onSuccess={() => {
                  refreshSharedListings();
                  navigate("/");
                }}
                onCancel={() => navigate("/")}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/my-godam"
            element={
              <MyGodamInventory
                onSwitchTab={handleSwitchTab}
                onOpenMunafa={handleOpenMunafa}
                onOpenParcha={handleOpenParcha}
                onOpenSyndicate={handleOpenSyndicate}
                showToast={showToast}
              />
            }
          />

          <Route
            path="/admin-investor"
            element={
              user?.role === "admin" ? (
                <AdminAndInvestorHub
                  user={user}
                  showToast={showToast}
                />
              ) : (
                <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white border-2 border-red-200 text-center space-y-4 shadow-lg">
                  <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
                    <SgIcon name="lock" size={28} />
                  </div>
                  <span className="inline-block px-3 py-1 rounded-full bg-red-600 text-xs font-extrabold sg-btn-white-text">
                    403 ACCESS DENIED — ADMIN ONLY
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Admin Dashboard Sirf Authorized StockGo Admin Ke Liye Hai
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Aap ka account ({user ? user.role : "Guest"}) Admin privileges nahi rakhta. Normal shopkeepers, buyers ya liquidators ko Admin Control Center ka access nahi mil sakta.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate("/")}
                    className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                  >
                    Wapas Wholesale Mandi Jayein
                  </button>
                </div>
              )
            }
          />

          <Route path="/engagement" element={<EngagementHub user={user} showToast={showToast} />} />
          <Route path="/big-features" element={<BigFeaturesHub user={user} showToast={showToast} />} />
          <Route path="/ai-deal-agent" element={<AiDealAgentHub user={user} showToast={showToast} />} />
          <Route path="/pro-features" element={<ProFeaturesHub user={user} showToast={showToast} />} />
          <Route path="/gap-features" element={<Navigate to="/sale-modes" replace />} />
          <Route path="/sale-modes" element={<SaleModesPage />} />
          <Route path="/manifest-claims" element={<ManifestClaimsPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/donation-routes" element={<DonationRoutesPage />} />
          <Route path="/photo-drafts" element={<PhotoDraftsPage />} />
          <Route path="/net-terms" element={<NetTermsPage />} />
          <Route path="/auth" element={authElement} />
          <Route path="/login" element={authElement} />
          <Route path="/signup" element={authElement} />

          <Route path="*" element={<Navigate to="/" replace />} />
            </>
          )}
        </Routes>
        </Suspense>
        )}
      </main>
      </div>

      {qrModalOpen && (
        <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="sg-qr-title" className="sg-modal-panel max-w-md w-full rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <SgIcon name="qr" size={18} className="text-emerald-700" />
                <h3 id="sg-qr-title" className="text-sm font-extrabold text-slate-900">
                  Gate-Pass QR & Batch Barcode Scanner
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close QR scanner"
                onClick={() => setQrModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-100 cursor-pointer"
              >
                <SgIcon name="x" size={14} />
              </button>
            </div>
            <form onSubmit={handleRunQrLookup} className="space-y-3">
              <label htmlFor="sg-qr-code" className="sg-sr-only">Gate-pass QR or batch barcode code</label>
              <input
                id="sg-qr-code"
                type="text"
                required
                value={qrCodeInput}
                onChange={(e) => setQrCodeInput(e.target.value)}
                placeholder="Enter SG-GP-..., SG-LOT-... or Carton Batch #"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-bold"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-700 text-xs font-extrabold sg-btn-white-text cursor-pointer"
              >
                Verify QR / Barcode in MongoDB
              </button>
            </form>
            {qrLookupResult && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                {qrLookupResult.scanType}: {qrLookupResult.message}
              </div>
            )}
          </div>
        </div>
      )}

      {bidTargetLot && (
        <Suspense fallback={<ModalLoadingFallback />}>
        <CashBidAndBarterModal
          lot={bidTargetLot}
          onClose={() => setBidTargetLot(null)}
          onSuccess={() => {
            setBidTargetLot(null);
            navigate("/proposals");
          }}
          showToast={showToast}
        />
        </Suspense>
      )}

      {syndicateTargetLot && (
        <Suspense fallback={<ModalLoadingFallback />}>
        <SyndicatePoolModal
          lot={syndicateTargetLot}
          onClose={() => setSyndicateTargetLot(null)}
          onSuccess={() => {
            setSyndicateTargetLot(null);
            navigate("/proposals");
          }}
          showToast={showToast}
        />
        </Suspense>
      )}

      {activeChatProposalId && (
        <Suspense fallback={<ModalLoadingFallback />}>
        <EncryptedChatModal
          proposalId={activeChatProposalId}
          onClose={() => setActiveChatProposalId(null)}
          showToast={showToast}
        />
        </Suspense>
      )}

      {activeGatePassProposalId && (
        <Suspense fallback={<ModalLoadingFallback />}>
        <GatePassAndHandoverModal
          proposalId={activeGatePassProposalId}
          onClose={() => setActiveGatePassProposalId(null)}
          onUpdated={() => {}}
          showToast={showToast}
        />
        </Suspense>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 sg-modal-backdrop flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="sg-info-modal-title" className="sg-modal-panel max-w-lg w-full rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 id="sg-info-modal-title" className="text-base font-extrabold text-slate-900">
                {modal.title}
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
                className="p-1.5 rounded-lg bg-slate-100 cursor-pointer"
              >
                <SgIcon name="x" size={14} />
              </button>
            </div>

            {modal.type === "munafa" && (
              <div className="space-y-4">
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-xl font-bold">
                  {modal.data.message}
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500">StockGo 1 Carton Rate</span>
                    <p className="text-lg font-extrabold text-slate-900 sg-num-bold mt-0.5">
                      PKR {modal.data.munafaBreakdown.stockgoClearancePerCartonPKR.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500">Aam Mandi Carton Rate</span>
                    <p className="text-lg font-extrabold text-slate-400 line-through sg-num-bold mt-0.5">
                      PKR {modal.data.munafaBreakdown.mandiWholesalePerCartonPKR.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-emerald-800 font-bold uppercase">
                      Khalis Munafa Per Carton
                    </span>
                    <p className="text-2xl font-extrabold text-emerald-700 sg-num-bold">
                      PKR {modal.data.munafaBreakdown.dukandarNetProfitPerCartonPKR.toLocaleString()} ({modal.data.munafaBreakdown.dukandarRoiPercent} ROI)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {modal.type === "parcha" && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-800">
                  {modal.data.headlineBannerText}
                </div>
                <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed">
                  {modal.data.whatsappReadyMessageText}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(modal.data.whatsappReadyMessageText);
                    showToast("WhatsApp Mandi Parcha Copy ho gaya!");
                  }}
                  className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-xs font-extrabold sg-btn-white-text cursor-pointer"
                >
                  Copy WhatsApp Mandi Parcha Text
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
