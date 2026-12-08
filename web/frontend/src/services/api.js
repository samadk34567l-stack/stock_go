const API_BASE = import.meta.env?.VITE_API_URL || "";

const getStoredToken = () => {
  try {
    return localStorage.getItem("stockgo_token");
  } catch {
    return null;
  }
};

const getHeaders = (isJson = true) => {
  const token = getStoredToken();
  const headers = {};
  if (isJson) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
};

// API responses should be JSON, but proxies/gateways can return HTML or empty
// bodies during outages. Parse defensively so callers show the API's fallback
// message instead of a raw JSON SyntaxError.
const parseApiJson = async (res) => {
  try {
    const text = await res.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch {
    return {};
  }
};

export const stockgoApi = {
  getBaseUrl: () => API_BASE || (typeof window !== "undefined" ? window.location.origin : ""),

  checkServerHealth: async () => {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: controller?.signal });
      const data = await parseApiJson(res);
      if (res.ok && data.success) return data;
      throw new Error(data.message || "Health check failed");
    } catch {
      const res2 = await fetch(`${API_BASE}/api/system/telemetry`);
      return parseApiJson(res2);
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  },

  registerShop: async (formData) => {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      body: formData,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Signup nakam raha!");
    return data;
  },

  loginShop: async (identifier, password) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ email: identifier, identifier, password }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Login nakam raha!");
    return data;
  },

  getMe: async () => {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Session expire ho chuka hai!");
    return data;
  },

  getMarketplaceFeed: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        params.append(k, String(v).trim());
      }
    });
    const res = await fetch(`${API_BASE}/api/listings/feed?${params.toString()}`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Marketplace feed load nahi ho saki!");
    return data;
  },

  fetchFeed: async (filters = {}) => {
    return stockgoApi.getMarketplaceFeed(filters);
  },

  createListing: async (formData) => {
    const res = await fetch(`${API_BASE}/api/listings/create`, {
      method: "POST",
      headers: getHeaders(false),
      body: formData,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Lot post karne mein masla aaya!");
    return data;
  },

  getMyInventory: async () => {
    const res = await fetch(`${API_BASE}/api/listings/my/inventory`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Godam inventory load nahi ho saki!");
    return data;
  },

  calculateMunafa: async (listingId, unitsPerCarton = 24) => {
    const res = await fetch(`${API_BASE}/api/dukandar-munafa/calculate/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ unitsPerCarton }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Munafa calculate nahi ho saka!");
    return data;
  },

  generateMandiParcha: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/mandi-parcha/generate/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Mandi Parcha nahi ban saka!");
    return data;
  },

  slashPriceTenPercent: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/price-drop-boost/${listingId}/price-drop`, {
      method: "PUT",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Price drop apply nahi ho saka!");
    return data;
  },

  toggleWatchLot: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/price-drop-boost/${listingId}/watch`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Watchlist update nahi ho saki!");
    return data;
  },

  submitCashBid: async ({ targetListingId, requestedCartons, offeredCashAmount }) => {
    const res = await fetch(`${API_BASE}/api/proposals/cash-bid`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ targetListingId, requestedCartons, offeredCashAmount }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Cash Bid lagane mein masla aaya!");
    return data;
  },

  previewBarterMath: async ({ targetListingId, barterOfferedListingId, requestedCartons }) => {
    const res = await fetch(`${API_BASE}/api/proposals/barter-preview`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ targetListingId, barterOfferedListingId, requestedCartons }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Barter hisab nahi ho saka!");
    return data;
  },

  submitBarterProposal: async ({ targetListingId, barterOfferedListingId, requestedCartons }) => {
    const res = await fetch(`${API_BASE}/api/proposals/barter-swap`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ targetListingId, barterOfferedListingId, requestedCartons }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Barter offer bhejne mein masla aaya!");
    return data;
  },

  getIncomingProposals: async () => {
    const res = await fetch(`${API_BASE}/api/proposals/incoming`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Incoming offers load nahi ho sakein!");
    return data;
  },

  getOutgoingProposals: async () => {
    const res = await fetch(`${API_BASE}/api/proposals/outgoing`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Outgoing offers load nahi ho sakein!");
    return data;
  },

  sellerRespondProposal: async (proposalId, payload) => {
    const res = await fetch(`${API_BASE}/api/proposals/${proposalId}/respond`, {
      method: "PUT",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Proposal response save nahi ho saka!");
    return data;
  },

  buyerRespondCounter: async (proposalId, action) => {
    const res = await fetch(`${API_BASE}/api/proposals/${proposalId}/counter-respond`, {
      method: "PUT",
      headers: getHeaders(true),
      body: JSON.stringify({ action }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Counter-offer response fail!");
    return data;
  },

  buyerWithdrawProposal: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/proposals/${proposalId}/withdraw`, {
      method: "PUT",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Offer withdraw nahi ho saki!");
    return data;
  },

  getEncryptedChatRoom: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/proposals/${proposalId}/chat`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Chat room load nahi ho saka!");
    return data;
  },

  sendEncryptedChatMessage: async (proposalId, messageText) => {
    const res = await fetch(`${API_BASE}/api/proposals/${proposalId}/chat`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ messageText }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Message nahi bheja ja saka!");
    return data;
  },

  sendEncryptedChatVoiceNote: async (proposalId, audioFile) => {
    const form = new FormData();
    form.append("audioVoiceNoteUrl", audioFile);
    form.append("messageText", "Voice note");
    const res = await fetch(`${API_BASE}/api/proposals/${proposalId}/chat`, {
      method: "POST",
      headers: getHeaders(false),
      body: form,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Voice note nahi bheja ja saka!");
    return data;
  },

  uploadSingleImage: async (file) => {
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`${API_BASE}/api/upload/single`, {
      method: "POST",
      headers: getHeaders(false),
      body: form,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Photo upload nahi ho saki!");
    return data;
  },

  uploadMultipleImages: async (files) => {
    const form = new FormData();
    Array.from(files || []).forEach((file) => form.append("images", file));
    const res = await fetch(`${API_BASE}/api/upload/multiple`, {
      method: "POST",
      headers: getHeaders(false),
      body: form,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Photos upload nahi ho sakin!");
    return data;
  },

  uploadVoiceNote: async (file) => {
    const form = new FormData();
    form.append("voiceNote", file);
    const res = await fetch(`${API_BASE}/api/upload/voice-note`, {
      method: "POST",
      headers: getHeaders(false),
      body: form,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Voice note upload nahi ho saka!");
    return data;
  },

  uploadMobileBase64Image: async (imageBase64) => {
    const res = await fetch(`${API_BASE}/api/upload/mobile-base64`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ base64Data: imageBase64 }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Mobile photo upload nahi ho saki!");
    return data;
  },

  getMyWalletLedger: async () => {
    const res = await fetch(`${API_BASE}/api/wallet/my-ledger`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Wallet ledger load nahi ho saka!");
    return data;
  },

  submitWalletTopUp: async (formData) => {
    const res = await fetch(`${API_BASE}/api/wallet/topup`, {
      method: "POST",
      headers: getHeaders(false),
      body: formData,
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Wallet Top-Up fail ho gaya!");
    return data;
  },

  subscribeProWholesaler: async () => {
    const res = await fetch(`${API_BASE}/api/wallet/subscribe-pro`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Pro Wholesaler subscribe nahi ho saka!");
    return data;
  },

  unlockDealAndContacts: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/wallet/unlock-deal/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Deal unlock nahi ho saki!");
    return data;
  },

  executeMurabahaCreditDeal: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/murabaha-credit/finance-deal/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Murabaha Credit deal fail ho gayi!");
    return data;
  },

  getPrintableGatePass: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/gatepass/${proposalId}`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Gate-Pass load nahi ho saka!");
    return data;
  },

  verifyHandoverOTP: async (proposalId, { buyerOtp, sellerBarterOtp, buyerInspectedGoods, cashPaidInPerson, barterExchangeConfirmed }) => {
    const res = await fetch(`${API_BASE}/api/gatepass/${proposalId}/verify-otp`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ buyerOtp, sellerBarterOtp, buyerInspectedGoods, cashPaidInPerson, barterExchangeConfirmed }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "OTP verification fail ho gayi!");
    return data;
  },

  reportSpotDefectAndRefund: async (proposalId, { rejectionReason, defectProofImage }) => {
    const res = await fetch(`${API_BASE}/api/gatepass/${proposalId}/spot-reject`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({
        rejectionReason,
        defectProofImage:
          defectProofImage ||
          "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg",
      }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Spot rejection fail ho gayi!");
    return data;
  },

  requestSpotDamageChhoot: async (proposalId, { damagedCartonsCount, requestedChhootPKR }) => {
    const res = await fetch(`${API_BASE}/api/spot-chhoot/request/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ damagedCartonsCount, requestedChhootPKR }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Spot Chhoot request fail ho gayi!");
    return data;
  },

  approveSpotDamageChhoot: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/spot-chhoot/approve/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Spot Chhoot approve nahi ho saki!");
    return data;
  },

  getLiveWholesaleAuctions: async () => {
    const res = await fetch(`${API_BASE}/api/wholesale-auctions/auctions/live`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Live Neelami board load nahi ho saka!");
    return data;
  },

  startFlashAuction24h: async (listingId, durationHours = 24, minBidIncrementPKR = 1000) => {
    const res = await fetch(`${API_BASE}/api/wholesale-auctions/${listingId}/auction/start`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ durationHours, minBidIncrementPKR }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Neelami shuru nahi ho saki!");
    return data;
  },

  placeFlashAuctionBid: async (listingId, bidAmountPKR) => {
    const res = await fetch(`${API_BASE}/api/wholesale-auctions/${listingId}/auction/bid`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ bidAmountPKR }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Neelami boli nahi lag saki!");
    return data;
  },

  finalizeWholesaleAuction: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/wholesale-auctions/${listingId}/auction/finalize`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Neelami finalize nahi ho saki!");
    return data;
  },

  getSyndicatePoolStatus: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/group-buy-syndicate/${listingId}/syndicate-status`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Syndicate Pool load nahi ho saka!");
    return data;
  },

  pledgeSplitLotSyndicate: async (listingId, pledgedCartons) => {
    const res = await fetch(`${API_BASE}/api/group-buy-syndicate/${listingId}/syndicate-pledge`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ pledgedCartons }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Syndicate Pool pledge fail ho gaya!");
    return data;
  },

  getWantedStockBoard: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.append(k, v);
    });
    const res = await fetch(`${API_BASE}/api/wanted-stock-demand/wanted/board?${params.toString()}`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Wanted Demand Board load nahi ho saka!");
    return data;
  },

  postWantedStockRequest: async (payload) => {
    const res = await fetch(`${API_BASE}/api/wanted-stock-demand/wanted/create`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Wanted Demand post nahi ho saki!");
    return data;
  },

  getSeasonalMelaFeed: async (seasonType = "") => {
    const q = seasonType ? `?seasonType=${encodeURIComponent(seasonType)}` : "";
    const res = await fetch(`${API_BASE}/api/seasonal-mela/feed${q}`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Seasonal Mela load nahi ho saka!");
    return data;
  },

  enrollLotInSeasonalMela: async (listingId, payload) => {
    const res = await fetch(`${API_BASE}/api/seasonal-mela/enroll/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Seasonal Mela enrollment fail!");
    return data;
  },

  getActiveMandiSchemesFeed: async () => {
    const res = await fetch(`${API_BASE}/api/bonus-scheme/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Trade Schemes load nahi ho sakein!");
    return data;
  },

  attachBonusCartonScheme: async (listingId, payload) => {
    const res = await fetch(`${API_BASE}/api/bonus-scheme/attach/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Bonus Scheme attach nahi ho saki!");
    return data;
  },

  getGodamSafaiPalletsFeed: async () => {
    const res = await fetch(`${API_BASE}/api/godam-safai-pallets/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Godam Safai Pallets load nahi ho sakein!");
    return data;
  },

  createGodamSafaiMixedPallet: async (listingId, payload) => {
    const res = await fetch(`${API_BASE}/api/godam-safai-pallets/create/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Godam Safai Pallet create nahi ho saki!");
    return data;
  },

  getColdChainVerifiedLots: async () => {
    const res = await fetch(`${API_BASE}/api/cold-chain-vault/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Cold-Chain Vault load nahi ho saka!");
    return data;
  },

  certifyColdChainLot: async (listingId, payload) => {
    const res = await fetch(`${API_BASE}/api/cold-chain-vault/certify/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Cold-Chain certification fail!");
    return data;
  },



  getAdminAnalytics: async () => {
    const res = await fetch(`${API_BASE}/api/admin/analytics`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Admin analytics load nahi ho sakein!");
    return data;
  },

  getInvestorReport: async () => {
    const res = await fetch(`${API_BASE}/api/investor/investor-report`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Investor report load nahi ho saki!");
    return data;
  },

  getKycList: async (status = "Approved") => {
    const res = await fetch(`${API_BASE}/api/admin/kyc?status=${status}`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "KYC list load nahi ho saki!");
    return data;
  },

  verifyShopKYC: async (userId, payload) => {
    const res = await fetch(`${API_BASE}/api/admin/kyc/${userId}`, {
      method: "PUT",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "KYC verification fail!");
    return data;
  },

  getPendingTopUps: async () => {
    const res = await fetch(`${API_BASE}/api/wallet/admin/pending-topups`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Pending Top-Ups load nahi ho sake!");
    return data;
  },

  reviewTopUpReceipt: async (transactionId, status) => {
    const res = await fetch(`${API_BASE}/api/wallet/admin/topup/${transactionId}`, {
      method: "PUT",
      headers: getHeaders(true),
      body: JSON.stringify({ status }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Top-Up review fail!");
    return data;
  },

  getDisputedDeals: async () => {
    const res = await fetch(`${API_BASE}/api/admin/disputes`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Disputes load nahi ho sake!");
    return data;
  },

  resolveDefectDispute: async (proposalId, decision) => {
    const res = await fetch(`${API_BASE}/api/admin/disputes/${proposalId}/resolve`, {
      method: "PUT",
      headers: getHeaders(true),
      body: JSON.stringify({ decision }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Dispute resolve fail!");
    return data;
  },

  getCityArbitrageRadar: async () => {
    const res = await fetch(`${API_BASE}/api/arbitrage-radar/opportunities`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Arbitrage Radar load nahi ho saka!");
    return data;
  },

  getSystemTelemetry: async () => {
    const res = await fetch(`${API_BASE}/api/system/telemetry`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Telemetry load nahi ho saki!");
    return data;
  },

  subscribeVipSaaSPlan: async (planTier) => {
    const res = await fetch(`${API_BASE}/api/vip-subscriptions/subscribe`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ planTier }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "VIP Plan subscribe nahi ho saka!");
    return data;
  },

  getVipEarlyAccessFeed: async () => {
    const res = await fetch(`${API_BASE}/api/vip-subscriptions/early-access-feed`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "VIP Early Access feed load nahi ho saki!");
    return data;
  },

  configureAutoBuySniperBot: async (payload) => {
    const res = await fetch(`${API_BASE}/api/sniper-bot/configure`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Sniper Bot rule save nahi ho saka!");
    return data;
  },

  getMySniperBotStatus: async () => {
    const res = await fetch(`${API_BASE}/api/sniper-bot/my-rules`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Sniper Bot status load nahi ho saka!");
    return data;
  },

  scanStoreErpInventoryHealth: async (inventorySkus, autoListCriticalRedLots = false) => {
    const res = await fetch(`${API_BASE}/api/erp-scanner/analyze`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({
        items: inventorySkus,
        inventorySkus,
        autoCreateRedListings: autoListCriticalRedLots,
        autoListCriticalRedLots,
      }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "ERP Health Scanner fail ho gaya!");
    if (data.erpHealthSummary && !data.erpHealthReport) {
      data.erpHealthReport = data.erpHealthSummary;
    }
    return data;
  },

  predictFairClearancePrice: async (payload) => {
    const res = await fetch(`${API_BASE}/api/ai-pricing-match/predict-price`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "AI Price Predictor fail ho gaya!");
    return data;
  },

  getAIBarterAndBuyerRecommendations: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/ai-pricing-match/${listingId}/ai-recommendations`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "AI Matchmaker fail ho gaya!");
    return data;
  },

  findTriangularBarterRings: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/smart-barter/${listingId}/triangular-barter`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "3-Way Circular Barter search fail!");
    return data;
  },

  getCorporateAndFactoryOutletFeed: async () => {
    const res = await fetch(`${API_BASE}/api/brand-factory-outlet/corporate-factory/feed`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Factory Outlet feed load nahi ho saki!");
    return data;
  },

  executeBrandBatchRecall: async (payload) => {
    const res = await fetch(`${API_BASE}/api/brand-factory-outlet/brand-recall/execute`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Batch Recall execute nahi ho saka!");
    return data;
  },

  getB2BCreditScoreReport: async () => {
    const res = await fetch(`${API_BASE}/api/rating-credit-score/dashboard/credit-score`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Credit Score report load nahi ho saki!");
    return data;
  },

  rateCompletedDeal: async (proposalId, payload = {}) => {
    const body = {
      ...payload,
      stars: payload.stars ?? payload.rating ?? 5,
      reviewNote: payload.reviewNote ?? payload.comment ?? "",
    };
    const res = await fetch(`${API_BASE}/api/rating-credit-score/${proposalId}/rate`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(body),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Rating save nahi ho saki!");
    return data;
  },

  getLiquidationTaxCertificate: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/tax-certificate/${proposalId}/liquidation-certificate`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Tax Write-Off Certificate load nahi ho saka!");
    return data;
  },

  getVerifiedCarbonCreditLedger: async () => {
    const res = await fetch(`${API_BASE}/api/carbon-credits/ledger`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Carbon Credit Ledger load nahi ho saka!");
    return data;
  },

  tagListingWithOrderBooker: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/mandi-booker/tag-listing/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Order-Booker tag nahi ho saka!");
    return data;
  },

  getBookerCommissionLedger: async (bookerPhone) => {
    const res = await fetch(`${API_BASE}/api/mandi-booker/earnings?bookerPhone=${encodeURIComponent(bookerPhone || "")}`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    return data;
  },

  claimOrderBookerDealCommission: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/mandi-booker/claim-commission/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Booker Commission claim nahi ho saka!");
    return data;
  },

  recordPartialCartonPickupTrip: async (proposalId, payload) => {
    const res = await fetch(`${API_BASE}/api/partial-pickup/record-trip/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Partial pickup trip record nahi ho saki!");
    return data;
  },

  getGatePassPickupTrips: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/partial-pickup/trips/${proposalId}`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Pickup trips load nahi ho sakein!");
    return data;
  },


  activateTransitTakafulCover: async (proposalId, payload = {}) => {
    const res = await fetch(`${API_BASE}/api/transit-takaful/activate/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Transit Takaful activate nahi ho saka!");
    return data;
  },

  configureBazaarPickupWindow: async (proposalId, payload) => {
    const res = await fetch(`${API_BASE}/api/bazaar-pickup-window/configure/${proposalId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Bazaar Pickup Window save nahi ho saki!");
    return data;
  },

  submitDrapOrPurchaseInvoiceBadge: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const raw = typeof arg1 === "object" ? arg1 : arg2 || {};
    const payload = {
      ...raw,
      complianceAuthority: raw.complianceAuthority || raw.verificationType || "Original_Distributor_Invoice",
      registrationOrInvoiceNumber: raw.registrationOrInvoiceNumber || raw.registrationNumber || "DRAP-VERIFIED",
      manufacturerOrDistributorName: raw.manufacturerOrDistributorName || raw.manufacturerName || "Authorized Principal",
    };
    const res = await fetch(`${API_BASE}/api/drap-halal-badge/submit/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "DRAP / Invoice Badge save nahi ho saka!");
    return data;
  },

  issueCompanyReplacementGuarantee: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/company-replacement/issue/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Company Replacement Parchi save nahi ho saki!");
    return data;
  },

  orderSampleTrialCarton: async (arg1, sampleCartonsQty = 1) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const qty = typeof arg1 === "object" ? arg1.sampleUnitsRequested || 1 : sampleCartonsQty;
    const res = await fetch(`${API_BASE}/api/sample-trial/order-sample/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ sampleCartonsQty: qty }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Sample Trial order nahi ho saka!");
    return data;
  },

  giveMandiZimanatVouch: async (arg1, arg2) => {
    const endorsedShopId = typeof arg1 === "object" ? arg1.targetShopId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/mandi-zimanat/vouch/${endorsedShopId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Mandi Zimanat darj nahi ho saki!");
    return data;
  },

  getShopMandiZimanatVouches: async (shopId) => {
    const res = await fetch(`${API_BASE}/api/mandi-zimanat/shop/${shopId}`);
    const data = await parseApiJson(res);
    return data;
  },

  registerPortContainerDirectLot: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/port-containers/register/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Port Container Lot register nahi ho saki!");
    return data;
  },

  getPortContainerLotsFeed: async () => {
    const res = await fetch(`${API_BASE}/api/port-containers/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Port Container feed load nahi ho saki!");
    return data;
  },

  tagExportLeftoverFactoryLot: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/export-leftovers/tag/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Export Leftover Lot tag nahi ho saki!");
    return data;
  },

  getExportLeftoverLotsFeed: async () => {
    const res = await fetch(`${API_BASE}/api/export-leftovers/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Export Leftover feed load nahi ho saki!");
    return data;
  },

  registerOuterBoxDampFlashDeal: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/outer-box-damp/register/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Outer-Box Damp deal save nahi ho saki!");
    return data;
  },

  getOuterBoxDampFlashFeed: async () => {
    const res = await fetch(`${API_BASE}/api/outer-box-damp/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Outer-Box Damp feed load nahi ho saki!");
    return data;
  },

  enrollWeeklyBazarMicroLot: async (arg1, arg2) => {
    const listingId = typeof arg1 === "object" ? arg1.listingId : arg1;
    const payload = typeof arg1 === "object" ? arg1 : arg2;
    const res = await fetch(`${API_BASE}/api/weekly-bazar-stalls/enroll/${listingId}`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Weekly Bazar Stall Lot enroll nahi ho saki!");
    return data;
  },

  getWeeklyBazarStallFeed: async () => {
    const res = await fetch(`${API_BASE}/api/weekly-bazar-stalls/feed`);
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Weekly Bazar Stall feed load nahi ho saki!");
    return data;
  },

  createStandingSupplyContract: async (payload) => {
    const res = await fetch(`${API_BASE}/api/standing-supply/create`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Standing Supply Contract save nahi ho saka!");
    return data;
  },

  getMyStandingSupplyContracts: async () => {
    const res = await fetch(`${API_BASE}/api/standing-supply/my-contracts`, {
      method: "GET",
      headers: getHeaders(false),
    });
    const data = await parseApiJson(res);
    return data;
  },

  exportInventoryCsv: async () => {
    const res = await fetch(`${API_BASE}/api/system/export-csv/inventory`, {
      method: "GET",
      headers: getHeaders(false),
    });
    return await res.text();
  },

  getAiDealAgentStatus: async () => {
    const res = await fetch(`${API_BASE}/api/ai-deal-agent/status`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "AI Deal Agent status load nahi ho saka!");
    return data;
  },

  getAiDailyPlan: async () => {
    const res = await fetch(`${API_BASE}/api/ai-deal-agent/daily-plan`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "AI daily plan load nahi ho saka!");
    return data;
  },

  askAiDealAgent: async (question) => {
    const res = await fetch(`${API_BASE}/api/ai-deal-agent/ask`, { method: "POST", headers: getHeaders(true), body: JSON.stringify({ question }) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "AI Deal Agent jawab nahi de saka!");
    return data;
  },

  createAiNegotiationDraft: async (payload) => {
    const res = await fetch(`${API_BASE}/api/ai-deal-agent/negotiation-draft`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "AI negotiation draft nahi ban saka!");
    return data;
  },

  getAiAgentSuite: async () => { const res = await fetch(`${API_BASE}/api/ai-agents/suite`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "AI Agent Suite load nahi ho saka!"); return data; },
  runAiAgent: async (agentId, question = "") => { const res = await fetch(`${API_BASE}/api/ai-agents/run/${agentId}`, { method: "POST", headers: getHeaders(true), body: JSON.stringify({ question }) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "AI agent run nahi ho saka!"); return data; },
  getProOverview: async () => { const res = await fetch(`${API_BASE}/api/pro-features/overview`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Pro overview load nahi ho saka!"); return data; },
  createInspection: async (listingId, payload) => { const res = await fetch(`${API_BASE}/api/pro-features/inspections/${listingId}`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Inspection save nahi ho saki!"); return data; },
  bulkImportListings: async (csvText) => { const res = await fetch(`${API_BASE}/api/pro-features/bulk-import`, { method: "POST", headers: getHeaders(true), body: JSON.stringify({ csvText }) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Bulk import fail ho gaya!"); return data; },
  scanBarcodeStock: async (payload) => { const res = await fetch(`${API_BASE}/api/pro-features/barcode/scan`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Barcode scan fail ho gaya!"); return data; },
  getBarcodeEvents: async () => { const res = await fetch(`${API_BASE}/api/pro-features/barcode/events`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Barcode events load nahi ho sake!"); return data; },
  getSellerCrm: async () => { const res = await fetch(`${API_BASE}/api/pro-features/crm`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "CRM load nahi ho saka!"); return data; },
  createCrmContact: async (payload) => { const res = await fetch(`${API_BASE}/api/pro-features/crm/contacts`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "CRM contact save nahi ho saka!"); return data; },
  promoteLot: async (listingId, payload) => { const res = await fetch(`${API_BASE}/api/pro-features/promoted-lots/${listingId}`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Lot promote nahi ho saka!"); return data; },
  getPromotedLots: async () => { const res = await fetch(`${API_BASE}/api/pro-features/promoted-lots`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Promoted lots load nahi ho sake!"); return data; },
  getBranches: async () => { const res = await fetch(`${API_BASE}/api/pro-features/branches`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Branches load nahi ho sakein!"); return data; },
  createBranch: async (payload) => { const res = await fetch(`${API_BASE}/api/pro-features/branches`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Branch save nahi ho saki!"); return data; },
  getStaff: async () => { const res = await fetch(`${API_BASE}/api/pro-features/staff`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Staff load nahi ho saka!"); return data; },
  createStaff: async (payload) => { const res = await fetch(`${API_BASE}/api/pro-features/staff`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Staff save nahi ho saka!"); return data; },
  createChallan: async (proposalId) => { const res = await fetch(`${API_BASE}/api/pro-features/challans/${proposalId}`, { method: "POST", headers: getHeaders(true), body: JSON.stringify({}) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Challan nahi ban saka!"); return data; },
  getChallans: async () => { const res = await fetch(`${API_BASE}/api/pro-features/challans`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Challans load nahi ho sake!"); return data; },
  getDemandForecast: async () => { const res = await fetch(`${API_BASE}/api/pro-features/demand-forecast`, { method: "GET", headers: getHeaders(false) }); const data = await parseApiJson(res); if (!res.ok || !data.success) throw new Error(data.message || "Demand forecast load nahi ho saka!"); return data; },

  getNotifications: async () => {
    const res = await fetch(`${API_BASE}/api/engagement/notifications`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Notifications load nahi ho sakein!");
    return data;
  },

  markAllNotificationsRead: async () => {
    const res = await fetch(`${API_BASE}/api/engagement/notifications/read-all`, { method: "PUT", headers: getHeaders(true) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Notifications read nahi ho sakein!");
    return data;
  },

  getSmartAlerts: async () => {
    const res = await fetch(`${API_BASE}/api/engagement/smart-alerts`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Smart alerts load nahi ho sakein!");
    return data;
  },

  createSmartAlert: async (payload) => {
    const res = await fetch(`${API_BASE}/api/engagement/smart-alerts`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Smart alert save nahi ho saka!");
    return data;
  },

  getDealTracking: async (proposalId) => {
    const res = await fetch(`${API_BASE}/api/engagement/deal-tracking/${proposalId}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Deal tracking load nahi ho saki!");
    return data;
  },

  getTrustProfile: async (userId) => {
    const res = await fetch(`${API_BASE}/api/engagement/trust-profile/${userId}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Trust profile load nahi ho saka!");
    return data;
  },

  getSellerAnalytics: async () => {
    const res = await fetch(`${API_BASE}/api/engagement/seller-analytics`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Seller analytics load nahi ho sakein!");
    return data;
  },

  getNearbyLots: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, value); });
    const res = await fetch(`${API_BASE}/api/engagement/nearby-lots?${params.toString()}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Nearby lots load nahi ho sakein!");
    return data;
  },

  getMyReferrals: async () => {
    const res = await fetch(`${API_BASE}/api/engagement/referrals/my`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Referral rewards load nahi ho sakein!");
    return data;
  },

  applyReferralCode: async (referralCode) => {
    const res = await fetch(`${API_BASE}/api/engagement/referrals/apply`, { method: "POST", headers: getHeaders(true), body: JSON.stringify({ referralCode }) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Referral code apply nahi ho saka!");
    return data;
  },

  getManifest: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/big-features/manifest/${listingId}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Manifest load nahi ho saka!");
    return data;
  },

  updateManifest: async (listingId, payload) => {
    const res = await fetch(`${API_BASE}/api/big-features/manifest/${listingId}`, { method: "PUT", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Manifest save nahi ho saka!");
    return data;
  },

  setAutoBid: async (payload) => {
    const res = await fetch(`${API_BASE}/api/big-features/auto-bid`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Auto-bid set nahi ho saki!");
    return data;
  },

  getMyAutoBids: async () => {
    const res = await fetch(`${API_BASE}/api/big-features/auto-bid/my`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Auto-bids load nahi ho sakein!");
    return data;
  },

  createFreightQuote: async (payload) => {
    const res = await fetch(`${API_BASE}/api/big-features/freight-quote`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Freight quote nahi ban saka!");
    return data;
  },

  getStorefronts: async (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, value); });
    const res = await fetch(`${API_BASE}/api/big-features/storefronts?${params.toString()}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Storefronts load nahi ho sakein!");
    return data;
  },

  getStorefront: async (userId) => {
    const res = await fetch(`${API_BASE}/api/big-features/storefronts/${userId}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Storefront load nahi ho saka!");
    return data;
  },

  followShop: async (userId) => {
    const res = await fetch(`${API_BASE}/api/big-features/follow/${userId}`, { method: "POST", headers: getHeaders(true) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Shop follow nahi ho saki!");
    return data;
  },

  getFollowing: async () => {
    const res = await fetch(`${API_BASE}/api/big-features/following`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Following load nahi ho saki!");
    return data;
  },

  getAuctionCalendar: async () => {
    const res = await fetch(`${API_BASE}/api/big-features/auction-calendar`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Auction calendar load nahi ho saka!");
    return data;
  },

  createRfqQuote: async (demandId, payload) => {
    const res = await fetch(`${API_BASE}/api/big-features/rfq/${demandId}/quotes`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "RFQ quote nahi bhej saka!");
    return data;
  },

  getRfqQuotes: async (demandId) => {
    const res = await fetch(`${API_BASE}/api/big-features/rfq/${demandId}/quotes`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "RFQ quotes load nahi ho sakein!");
    return data;
  },

  createLotReel: async (payload) => {
    const res = await fetch(`${API_BASE}/api/big-features/reels`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Lot reel nahi lag saki!");
    return data;
  },

  getLotReels: async () => {
    const res = await fetch(`${API_BASE}/api/big-features/reels`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Lot reels load nahi ho sakein!");
    return data;
  },

  createLiveSellingSession: async (payload) => {
    const res = await fetch(`${API_BASE}/api/big-features/live-selling`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Live selling session nahi ban saka!");
    return data;
  },

  getLiveSellingSessions: async () => {
    const res = await fetch(`${API_BASE}/api/big-features/live-selling`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Live selling sessions load nahi ho sakein!");
    return data;
  },

  updateLiveSellingSession: async (sessionId, action) => {
    const res = await fetch(`${API_BASE}/api/big-features/live-selling/${sessionId}/${action}`, { method: "POST", headers: getHeaders(true) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Live selling update nahi ho saka!");
    return data;
  },

  saveLot: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/big-features/saved-lots/${listingId}`, { method: "POST", headers: getHeaders(true) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Lot save nahi ho saki!");
    return data;
  },

  getSavedLots: async () => {
    const res = await fetch(`${API_BASE}/api/big-features/saved-lots`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Saved lots load nahi ho sakein!");
    return data;
  },

  getShareLot: async (listingId) => {
    const res = await fetch(`${API_BASE}/api/big-features/share/${listingId}`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Share text nahi ban saka!");
    return data;
  },














  getGapOverview: async () => {
    const res = await fetch(`${API_BASE}/api/gap-features/overview`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Gap overview load nahi ho saka!");
    return data;
  },

  updateSaleControls: async (listingId, payload) => {
    const res = await fetch(`${API_BASE}/api/gap-features/sale-controls/${listingId}`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Sale controls update nahi ho sake!");
    return data;
  },

  createManifestClaim: async (payload) => {
    const res = await fetch(`${API_BASE}/api/gap-features/manifest-claims`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Manifest claim nahi ban saka!");
    return data;
  },

  getManifestClaims: async () => {
    const res = await fetch(`${API_BASE}/api/gap-features/manifest-claims`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Manifest claims load nahi ho sakein!");
    return data;
  },

  createWatchlist: async (payload) => {
    const res = await fetch(`${API_BASE}/api/gap-features/watchlist`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Watchlist save nahi ho saki!");
    return data;
  },

  getWatchlist: async () => {
    const res = await fetch(`${API_BASE}/api/gap-features/watchlist`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Watchlist load nahi ho saki!");
    return data;
  },

  createDonationRoute: async (payload) => {
    const res = await fetch(`${API_BASE}/api/gap-features/donation-routes`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Donation route nahi ban saka!");
    return data;
  },

  createPhotoDraft: async (payload) => {
    const res = await fetch(`${API_BASE}/api/gap-features/photo-drafts`, { method: "POST", headers: getHeaders(true), body: JSON.stringify(payload) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Photo draft nahi ban saka!");
    return data;
  },

  getNetTerms: async () => {
    const res = await fetch(`${API_BASE}/api/gap-features/net-terms`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Net terms load nahi ho sake!");
    return data;
  },

  getLaunchReadiness: async () => {
    const res = await fetch(`${API_BASE}/api/gap-features/admin/launch-readiness`, { method: "GET", headers: getHeaders(false) });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "Launch readiness load nahi ho saki!");
    return data;
  },
  scanQrGatePassOrBatchBarcode: async (scannedCode) => {
    const res = await fetch(`${API_BASE}/api/mobile-app/scan-qr-barcode`, {
      method: "POST",
      headers: getHeaders(true),
      body: JSON.stringify({ scannedCode }),
    });
    const data = await parseApiJson(res);
    if (!res.ok || !data.success) throw new Error(data.message || "QR / Barcode scan fail!");
    return data;
  },
};

export const api = stockgoApi;
