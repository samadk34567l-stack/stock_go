const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const { askAiProvider, getAiProviderStatus } = require("../utils/aiProvider");

const PAID_TIERS = ["Silver_Pro_3K", "Gold_Arbitrage_10K", "Enterprise_Factory_25K"];
const isPaidUser = (user) => user?.role === "admin" || (( !user?.proSubscriptionExpiresAt || new Date(user.proSubscriptionExpiresAt) > new Date()) && (PAID_TIERS.includes(user?.subscriptionPlanTier) || user?.isProWholesaler));
const requirePaid = (req, res) => { if (isPaidUser(req.user)) return true; res.status(403).json({ success: false, paidOnly: true, message: "AI Agent Suite sirf paid users ke liye hai." }); return false; };
const daysUntil = (date) => date ? Math.ceil((new Date(date).getTime() - Date.now()) / 86400000) : null;

const AGENTS = [
  { id: "market-investigator", name: "Market Investigator Agent", icon: "MI", power: "B-Stock style market scan: category demand, price gaps, wanted buyers aur near-expiry pressure investigate karta hai." },
  { id: "expiry-rescue", name: "Expiry Rescue Agent", icon: "ER", power: "Near-expiry lots ko rescue plan deta hai: discount, barter, auction aur nearby buyer priority." },
  { id: "buyer-hunter", name: "Buyer Hunter Agent", icon: "BH", power: "Wanted stock, repeat buyers aur same-category shops se best buyer targets dhoondta hai." },
  { id: "price-war", name: "Price War Agent", icon: "PW", power: "Similar lots se price compare karke fast-sale, barter aur counter-offer strategy deta hai." },
  { id: "trust-investigator", name: "Trust Investigator Agent", icon: "TI", power: "KYC, ratings, completed deals, fraud strikes aur inspection gaps se trust risk check karta hai." },
  { id: "logistics-optimizer", name: "Logistics Optimizer Agent", icon: "LO", power: "City clusters, cartons aur freight pressure dekh kar route/vehicle suggestion deta hai." },
  { id: "inventory-auditor", name: "Inventory Auditor Agent", icon: "IA", power: "Barcode, manifest, inspection, expiry aur stock mismatch audit karta hai." },
];

const loadData = async (user) => {
  const [myListings, marketListings, proposals, users] = await Promise.all([
    Listing.find({ seller: user._id }).sort({ expiryDate: 1, createdAt: -1 }).limit(50).lean(),
    Listing.find({ status: "Active" }).sort({ viewsCount: -1, createdAt: -1 }).limit(100).lean(),
    Proposal.find({ $or: [{ seller: user._id }, { buyer: user._id }] }).populate("targetListing", "title category askingClearancePrice").sort({ createdAt: -1 }).limit(100).lean(),
    User.find({ kycStatus: "Approved", isBanned: false }).select("shopName city area shopCategory ratingAverage completedDealsCount wantedStockRequests fraudStrikes").limit(100).lean(),
  ]);
  return { myListings, marketListings, proposals, users };
};

const categoryStats = ({ marketListings, proposals, users }) => {
  const categories = ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"];
  return categories.map((category) => {
    const lots = marketListings.filter((l) => l.category === category);
    const wanted = users.reduce((sum, u) => sum + (u.wantedStockRequests || []).filter((w) => w.category === category && w.status === "Open").length, 0);
    const proposalCount = proposals.filter((p) => p.targetListing?.category === category).length;
    const views = lots.reduce((sum, l) => sum + (l.viewsCount || 0), 0);
    const avgPrice = lots.length ? Math.round(lots.reduce((sum, l) => sum + (l.askingClearancePrice || 0), 0) / lots.length) : 0;
    const nearExpiry = lots.filter((l) => { const d = daysUntil(l.expiryDate); return d !== null && d <= 45; }).length;
    const score = Math.min(100, wanted * 12 + proposalCount * 8 + views + nearExpiry * 3);
    return { category, score, activeLots: lots.length, wanted, proposalCount, views, avgPricePKR: avgPrice, nearExpiry };
  }).sort((a, b) => b.score - a.score);
};

const runAgentLogic = async (agentId, user) => {
  const data = await loadData(user);
  const stats = categoryStats(data);
  if (agentId === "market-investigator") return { headline: `Sab se strong market ${stats[0]?.category || "Grocery_FMCG"} hai.`, findings: stats, actions: ["High score category mein lot promote karein", "Wanted buyers ko RFQ/quote bhejein", "Near-expiry lots ko pehle price-drop karein"] };
  if (agentId === "expiry-rescue") {
    const lots = data.myListings.map((l) => ({ listingId: l._id, title: l.title, daysLeft: daysUntil(l.expiryDate), cartons: l.availableCartons, action: daysUntil(l.expiryDate) <= 15 ? "Aaj fast-sale + barter push" : daysUntil(l.expiryDate) <= 30 ? "Discount + smart alert" : "Normal monitor" })).filter((l) => l.daysLeft !== null).sort((a, b) => a.daysLeft - b.daysLeft);
    return { headline: `${lots.filter((l) => l.daysLeft <= 30).length} lots ko rescue priority chahiye.`, findings: lots.slice(0, 10), actions: ["Critical lots par 20-25% fast discount test karein", "Nearby buyers ko alert bhejein", "Barter option open rakhein"] };
  }
  if (agentId === "buyer-hunter") {
    const targets = [];
    data.myListings.forEach((listing) => data.users.forEach((buyer) => (buyer.wantedStockRequests || []).forEach((want) => { if (want.category === listing.category && want.status === "Open") targets.push({ listing: listing.title, buyer: buyer.shopName, city: buyer.city, wanted: want.title, budgetPKR: want.maxBudgetPKR, rating: buyer.ratingAverage }); })));
    return { headline: `${targets.length} buyer matches mile.`, findings: targets.slice(0, 10), actions: ["Top buyers ko negotiation draft bhejein", "Cash spot inspection clearly likhein", "Repeat buyers ko CRM follow-up mein add karein"] };
  }
  if (agentId === "price-war") {
    const findings = data.myListings.slice(0, 10).map((listing) => { const similar = data.marketListings.filter((l) => l.category === listing.category && String(l._id) !== String(listing._id)); const avg = similar.length ? Math.round(similar.reduce((s, l) => s + l.askingClearancePrice, 0) / similar.length) : listing.askingClearancePrice; return { listingId: listing._id, title: listing.title, yourPricePKR: listing.askingClearancePrice, marketAvgPKR: avg, position: listing.askingClearancePrice <= avg ? "Competitive" : "High", fastSalePKR: Math.round(Math.min(listing.askingClearancePrice, avg) * 0.92) }; });
    return { headline: "Price position check ho gaya.", findings, actions: ["High price lots par fast-sale price test karein", "Competitive lots ko promote karein", "Counter offer mein barter value bhi dein"] };
  }
  if (agentId === "trust-investigator") {
    const findings = data.users.slice(0, 10).map((u) => ({ shopName: u.shopName, rating: u.ratingAverage, completedDeals: u.completedDealsCount, fraudStrikes: u.fraudStrikes, risk: u.fraudStrikes > 0 ? "Review" : u.completedDealsCount >= 5 ? "Trusted" : "New" }));
    return { headline: "Trust scan complete.", findings, actions: ["New buyers ke sath gate-pass aur inspection strict rakhein", "Trusted buyers ko repeat deal priority dein", "Inspection badge wale lots ko highlight karein"] };
  }
  if (agentId === "logistics-optimizer") {
    const cityMap = {};
    data.marketListings.forEach((l) => { const key = l.branchName || "Main city cluster"; cityMap[key] = (cityMap[key] || 0) + (l.availableCartons || 0); });
    return { headline: "Logistics clusters ready hain.", findings: Object.entries(cityMap).map(([cluster, cartons]) => ({ cluster, cartons, vehicle: cartons > 80 ? "Truck" : cartons > 25 ? "Mazda / Shahzore" : "Suzuki" })), actions: ["Same city lots ko combined freight quote dein", "Buyer ko inspection visit time clear dein", "Gate-pass ke sath challan ready rakhein"] };
  }
  const findings = data.myListings.map((l) => ({ listingId: l._id, title: l.title, missing: [!l.barcodeCode && "barcode", !l.manifestItems?.length && "manifest", l.inspectionStatus !== "Verified" && "verified inspection", !l.expiryDate && "expiry date"].filter(Boolean) }));
  return { headline: `${findings.filter((f) => f.missing.length).length} lots mein audit gaps hain.`, findings: findings.slice(0, 10), actions: ["Barcode code add karein", "Manifest items complete karein", "Verified inspection badge lein"] };
};

exports.getAgentSuite = async (req, res) => {
  try { res.status(200).json({ success: true, paidAccess: isPaidUser(req.user), provider: getAiProviderStatus(), agents: AGENTS }); }
  catch (error) { handleError(res, error, "AI Agent Suite load nahi ho saka!"); }
};

exports.runAgent = async (req, res) => {
  try {
    if (!requirePaid(req, res)) return;
    const agent = AGENTS.find((item) => item.id === req.params.agentId);
    if (!agent) return res.status(404).json({ success: false, message: "Agent nahi mila!" });
    const result = await runAgentLogic(agent.id, req.user);
    const fallbackText = `${agent.name}: ${result.headline} Actions: ${result.actions.join("; ")}. AI sirf mashwara deta hai; final deal approval user khud deta hai.`;
    const ai = await askAiProvider({ systemPrompt: "You are a StockGo AI agent for Pakistani B2B deadstock trading. Reply in simple Roman Urdu. Suggest only. Payment is cash in person after inspection; wallet only 1% seller + 1% buyer commission.", userPrompt: JSON.stringify({ agent, result, userQuestion: req.body?.question || "" }), fallbackText });
    res.status(200).json({ success: true, agent, ...result, summary: ai.text, provider: ai.provider, usedExternalAi: ai.usedExternalAi });
  } catch (error) { handleError(res, error, "AI agent run nahi ho saka!"); }
};
