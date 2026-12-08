import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE } from "./config";

const TOKEN_KEY = "stockgo_token";
const USER_KEY = "stockgo_user";

export const saveSession = async (token, user) => {
  if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
  if (user) await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const clearSession = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
};

export const loadSession = async () => {
  const [token, userJson] = await AsyncStorage.multiGet([TOKEN_KEY, USER_KEY]).then((pairs) =>
    pairs.map((pair) => pair[1])
  );
  let user = null;
  try {
    user = userJson ? JSON.parse(userJson) : null;
  } catch {
    user = null;
  }
  return { token, user };
};

const getToken = async () => AsyncStorage.getItem(TOKEN_KEY);

const parseJson = async (res) => {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { success: true, message: text.slice(0, 1200), rawText: text };
  }
};

const request = async (path, options = {}) => {
  const token = await getToken();
  const headers = { ...(options.headers || {}) };
  if (options.json !== false && options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await parseJson(res);
  if (!res.ok || data.success === false) {
    throw new Error(data.message || "Request fail ho gayi. Backend URL aur server check karein.");
  }
  return data;
};

const toFormData = (values) => {
  const form = new FormData();
  Object.entries(values || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      form.append(key, String(value));
    }
  });
  return form;
};

export const callFeature = async ({ method = "GET", path, body, query }) => {
  let finalPath = path;
  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") params.append(key, String(value).trim());
    });
    const qs = params.toString();
    if (qs) finalPath = `${finalPath}${finalPath.includes("?") ? "&" : "?"}${qs}`;
  }
  const options = { method };
  if (body !== undefined && method !== "GET") options.body = JSON.stringify(body);
  return request(finalPath, options);
};

const fileFromUri = (uri, name, type) => ({ uri, name, type });

export const api = {
  callFeature,
  uploadImageUri: (uri) => {
    const form = new FormData();
    form.append("image", fileFromUri(uri, "stockgo-lot.jpg", "image/jpeg"));
    return request("/api/upload/single", { method: "POST", body: form, json: false });
  },
  sendChatVoiceNote: (proposalId, uri) => {
    const form = new FormData();
    form.append("audioVoiceNoteUrl", fileFromUri(uri, "stockgo-voice-note.m4a", "audio/m4a"));
    form.append("messageText", "Voice note");
    return request(`/api/encrypted-chat/${proposalId}/chat`, { method: "POST", body: form, json: false });
  },
  baseUrl: API_BASE,
  login: (identifier, password) =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: identifier, identifier, password }),
    }),
  register: (values) => request("/api/auth/register", { method: "POST", body: toFormData(values), json: false }),
  getMe: () => request("/api/auth/me"),
  bootstrap: () => request("/api/mobile-app/bootstrap"),
  registerDevice: (payload) =>
    request("/api/mobile-app/register-device", { method: "POST", body: JSON.stringify(payload) }),
  marketplaceFeed: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") params.append(key, String(value).trim());
    });
    return request(`/api/listings/feed?${params.toString()}`);
  },
  createListing: (values) => request("/api/listings/create", { method: "POST", body: toFormData(values), json: false }),
  myInventory: () => request("/api/listings/my/inventory"),
  cashBid: (payload) => request("/api/proposals/cash-bid", { method: "POST", body: JSON.stringify(payload) }),
  barterSwap: (payload) => request("/api/proposals/barter-swap", { method: "POST", body: JSON.stringify(payload) }),
  incomingProposals: () => request("/api/proposals/incoming"),
  outgoingProposals: () => request("/api/proposals/outgoing"),
  sellerRespond: (proposalId, payload) =>
    request(`/api/proposals/${proposalId}/respond`, { method: "PUT", body: JSON.stringify(payload) }),
  buyerCounterRespond: (proposalId, action) =>
    request(`/api/proposals/${proposalId}/counter-respond`, { method: "PUT", body: JSON.stringify({ action }) }),
  withdrawProposal: (proposalId) => request(`/api/proposals/${proposalId}/withdraw`, { method: "PUT" }),
  chatRoom: (proposalId) => request(`/api/proposals/${proposalId}/chat`),
  sendChat: (proposalId, messageText) =>
    request(`/api/proposals/${proposalId}/chat`, { method: "POST", body: JSON.stringify({ messageText }) }),
  walletLedger: () => request("/api/wallet/my-ledger"),
  walletTopup: (payload) => request("/api/wallet/topup", { method: "POST", body: JSON.stringify(payload) }),
  subscribePro: () => request("/api/wallet/subscribe-pro", { method: "POST", body: JSON.stringify({}) }),
  scanQr: (scannedCode) =>
    request("/api/mobile-app/scan-qr-barcode", { method: "POST", body: JSON.stringify({ scannedCode }) }),
  getAiAgentSuite: () => request("/api/ai-agents/suite"),
  runAiAgent: (agentId, question = "") => request(`/api/ai-agents/run/${agentId}`, { method: "POST", body: JSON.stringify({ question }) }),
  getProOverview: () => request("/api/pro-features/overview"),
  scanBarcodeStock: (payload) => request("/api/pro-features/barcode/scan", { method: "POST", body: JSON.stringify(payload) }),
  getDemandForecast: () => request("/api/pro-features/demand-forecast"),
  getAiDealAgentStatus: () => request("/api/ai-deal-agent/status"),
  getAiDailyPlan: () => request("/api/ai-deal-agent/daily-plan"),
  askAiDealAgent: (question) => request("/api/ai-deal-agent/ask", { method: "POST", body: JSON.stringify({ question }) }),
  getNotifications: () => request("/api/engagement/notifications"),
  markAllNotificationsRead: () => request("/api/engagement/notifications/read-all", { method: "PUT" }),
  getSmartAlerts: () => request("/api/engagement/smart-alerts"),
  createSmartAlert: (payload) => request("/api/engagement/smart-alerts", { method: "POST", body: JSON.stringify(payload) }),
  getDealTracking: (proposalId) => request(`/api/engagement/deal-tracking/${proposalId}`),
  getTrustProfile: (userId) => request(`/api/engagement/trust-profile/${userId}`),
  getSellerAnalytics: () => request("/api/engagement/seller-analytics"),
  getNearbyLots: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, String(value)); });
    return request(`/api/engagement/nearby-lots?${params.toString()}`);
  },
  getMyReferrals: () => request("/api/engagement/referrals/my"),
  applyReferralCode: (referralCode) => request("/api/engagement/referrals/apply", { method: "POST", body: JSON.stringify({ referralCode }) }),
  getManifest: (listingId) => request(`/api/big-features/manifest/${listingId}`),
  updateManifest: (listingId, payload) => request(`/api/big-features/manifest/${listingId}`, { method: "PUT", body: JSON.stringify(payload) }),
  setAutoBid: (payload) => request("/api/big-features/auto-bid", { method: "POST", body: JSON.stringify(payload) }),
  getMyAutoBids: () => request("/api/big-features/auto-bid/my"),
  createFreightQuote: (payload) => request("/api/big-features/freight-quote", { method: "POST", body: JSON.stringify(payload) }),
  getStorefronts: () => request("/api/big-features/storefronts"),
  getStorefront: (userId) => request(`/api/big-features/storefronts/${userId}`),
  followShop: (userId) => request(`/api/big-features/follow/${userId}`, { method: "POST" }),
  getFollowing: () => request("/api/big-features/following"),
  getAuctionCalendar: () => request("/api/big-features/auction-calendar"),
  createRfqQuote: (demandId, payload) => request(`/api/big-features/rfq/${demandId}/quotes`, { method: "POST", body: JSON.stringify(payload) }),
  getRfqQuotes: (demandId) => request(`/api/big-features/rfq/${demandId}/quotes`),
  createLotReel: (payload) => request("/api/big-features/reels", { method: "POST", body: JSON.stringify(payload) }),
  getLotReels: () => request("/api/big-features/reels"),
  createLiveSellingSession: (payload) => request("/api/big-features/live-selling", { method: "POST", body: JSON.stringify(payload) }),
  getLiveSellingSessions: () => request("/api/big-features/live-selling"),
  updateLiveSellingSession: (sessionId, action) => request(`/api/big-features/live-selling/${sessionId}/${action}`, { method: "POST" }),
  saveLot: (listingId) => request(`/api/big-features/saved-lots/${listingId}`, { method: "POST" }),
  getSavedLots: () => request("/api/big-features/saved-lots"),
  getShareLot: (listingId) => request(`/api/big-features/share/${listingId}`),
  adminAnalytics: () => request("/api/admin/analytics"),
  kycList: (status = "Approved") => request(`/api/admin/kyc?status=${status}`),
  verifyKyc: (userId, payload) => request(`/api/admin/kyc/${userId}`, { method: "PUT", body: JSON.stringify(payload) }),
  pendingTopUps: () => request("/api/wallet/admin/pending-topups"),
  reviewTopUp: (transactionId, status) =>
    request(`/api/wallet/admin/topup/${transactionId}`, { method: "PUT", body: JSON.stringify({ status }) }),
  disputes: () => request("/api/admin/disputes"),
  resolveDispute: (proposalId, decision) =>
    request(`/api/admin/disputes/${proposalId}/resolve`, { method: "PUT", body: JSON.stringify({ decision }) }),
};
