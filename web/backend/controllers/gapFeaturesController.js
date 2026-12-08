const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const ManifestClaim = require("../models/ManifestClaim");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const MobileDeviceSession = require("../models/MobileDeviceSession");
const BuyerWatchlist = require("../models/BuyerWatchlist");
const DonationRoute = require("../models/DonationRoute");
const PhotoListingDraft = require("../models/PhotoListingDraft");
const handleError = require("../utils/handleError");
const { askAiProvider } = require("../utils/aiProvider");

const money = (v) => Math.round(Number(v || 0));
const isAdmin = (u) => u?.role === "admin";
exports.getGapOverview = async (req, res) => {
  try {
    const [claims, watchlist, donations, drafts] = await Promise.all([
      ManifestClaim.countDocuments({ $or: [{ seller: req.user._id }, { buyer: req.user._id }] }),
      BuyerWatchlist.countDocuments({ owner: req.user._id }),
      DonationRoute.countDocuments({ seller: req.user._id }),
      PhotoListingDraft.countDocuments({ seller: req.user._id }),
    ]);
    res.status(200).json({ success: true, overview: { claims, watchlist, donations, drafts }, gaps: ["Sale modes", "Brand protection", "Manifest claims", "Buyer watchlist", "Donation routing", "Photo/barcode listing draft", "Net terms eligibility"] });
  } catch (error) { handleError(res, error, "Gap features overview load nahi ho saka!"); }
};

exports.updateSaleControls = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });
    if (!isAdmin(req.user) && String(listing.seller) !== String(req.user._id)) return res.status(403).json({ success: false, message: "Sirf apni listing update kar sakte hain!" });
    listing.saleMode = req.body.saleMode || listing.saleMode;
    listing.brandProtectionMode = req.body.brandProtectionMode || listing.brandProtectionMode;
    listing.restrictedCities = Array.isArray(req.body.restrictedCities) ? req.body.restrictedCities : String(req.body.restrictedCities || "").split(",").map((x) => x.trim()).filter(Boolean);
    listing.donationEligible = Boolean(req.body.donationEligible);
    listing.acceptanceWindowHours = Math.min(720, Math.max(1, money(req.body.acceptanceWindowHours || listing.acceptanceWindowHours || 48)));
    await listing.save();
    res.status(200).json({ success: true, message: "Sale controls update ho gaye.", listing });
  } catch (error) { handleError(res, error, "Sale controls update nahi ho sake!"); }
};

exports.createManifestClaim = async (req, res) => {
  try {
    const listing = await Listing.findById(req.body.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });
    const claim = await ManifestClaim.create({ listing: listing._id, proposal: req.body.proposalId || null, buyer: req.user._id, seller: listing.seller, manifestLine: req.body.manifestLine, issueType: req.body.issueType || "Quantity_Mismatch", expectedQuantity: money(req.body.expectedQuantity), observedQuantity: money(req.body.observedQuantity), evidenceImageUrl: req.body.evidenceImageUrl || "", notes: req.body.notes || "" });
    res.status(201).json({ success: true, message: "Manifest claim open ho gaya. Cash payment se pehle seller review karega.", claim });
  } catch (error) { handleError(res, error, "Manifest claim nahi ban saka!"); }
};

exports.getManifestClaims = async (req, res) => {
  try { res.status(200).json({ success: true, claims: await ManifestClaim.find({ $or: [{ seller: req.user._id }, { buyer: req.user._id }] }).sort({ createdAt: -1 }).limit(50).lean() }); }
  catch (error) { handleError(res, error, "Manifest claims load nahi ho sake!"); }
};

exports.createWatchlist = async (req, res) => {
  try { const item = await BuyerWatchlist.create({ owner: req.user._id, targetUser: req.body.targetUserId || null, targetName: req.body.targetName, listType: req.body.listType || "Watch", reason: req.body.reason || "" }); res.status(201).json({ success: true, message: "Watchlist update ho gayi.", item }); }
  catch (error) { handleError(res, error, "Watchlist save nahi ho saki!"); }
};

exports.getWatchlist = async (req, res) => {
  try { res.status(200).json({ success: true, items: await BuyerWatchlist.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean() }); }
  catch (error) { handleError(res, error, "Watchlist load nahi ho saki!"); }
};

exports.createDonationRoute = async (req, res) => {
  try {
    const listing = await Listing.findById(req.body.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });
    if (listing.expiryDate && new Date(listing.expiryDate) < new Date()) return res.status(400).json({ success: false, message: "Expired stock donate nahi ho sakta. Compliance check karein." });
    const route = await DonationRoute.create({ listing: listing._id, seller: listing.seller, receiverType: req.body.receiverType || "Discount_Grocer", receiverName: req.body.receiverName, cartons: Math.max(1, money(req.body.cartons || listing.availableCartons)) });
    listing.donationEligible = true; await listing.save();
    res.status(201).json({ success: true, message: "Donation/discount route request ban gayi.", route });
  } catch (error) { handleError(res, error, "Donation route nahi ban saka!"); }
};

exports.createPhotoDraft = async (req, res) => {
  try {
    const barcode = req.body.barcodeCode || "";
    const fallbackText = `Draft listing: ${req.body.titleHint || "Surplus lot"} | Category ${req.body.category || req.user.shopCategory} | Barcode ${barcode || "manual"} | Photo dekh kar title, expiry, condition aur cartons confirm karein.`;
    const ai = await askAiProvider({ systemPrompt: "Create a StockGo listing draft in simple Roman Urdu from photo/barcode hints. Do not invent expiry or quantity; ask seller to confirm.", userPrompt: JSON.stringify(req.body || {}), fallbackText });
    const draft = await PhotoListingDraft.create({ seller: req.user._id, photoUrl: req.body.photoUrl || "", barcodeCode: barcode, suggestedTitle: req.body.titleHint || "Surplus lot draft", suggestedCategory: req.body.category || req.user.shopCategory, suggestedStockType: req.body.stockType || "Dead_Stock", suggestedCondition: req.body.conditionGrade || "Grade_A_Sealed", draftText: ai.text });
    res.status(201).json({ success: true, message: "Photo/barcode listing draft ban gaya.", draft, provider: ai.provider });
  } catch (error) { handleError(res, error, "Photo draft nahi ban saka!"); }
};

exports.getNetTermsEligibility = async (req, res) => {
  try {
    const completed = req.user.completedDealsCount || 0;
    const rating = req.user.ratingAverage || 5;
    const strikes = req.user.fraudStrikes || 0;
    const score = Math.max(0, Math.min(100, completed * 8 + rating * 10 - strikes * 25 + (req.user.kycStatus === "Approved" ? 20 : 0)));
    const eligible = score >= 60 && strikes === 0;
    res.status(200).json({ success: true, score, eligible, suggestedTerms: eligible ? "Murabaha / net terms review eligible" : "Pehle cash-spot deals aur trust score barhayein", note: "StockGo product payment web se nahi leta; credit sirf approved Murabaha workflow se hoga." });
  } catch (error) { handleError(res, error, "Net terms eligibility check nahi ho saka!"); }
};

exports.getLaunchReadiness = async (req, res) => {
  try {
    if (!isAdmin(req.user)) return res.status(403).json({ success: false, message: "Launch readiness sirf admin dekh sakta hai!" });
    const [productCommission, pendingTopups, pendingKyc, pushSessions] = await Promise.all([
      Proposal.aggregate([{ $match: { commissionCollectedAt: { $ne: null } } }, { $group: { _id: null, seller: { $sum: "$sellerCommissionPKR" }, buyer: { $sum: "$buyerCommissionPKR" }, deals: { $sum: 1 } } }]),
      Transaction.countDocuments({ type: "Wallet_TopUp", status: "Pending_Admin_Approval" }),
      User.countDocuments({ kycStatus: "Pending" }),
      MobileDeviceSession.countDocuments({ expoPushToken: { $regex: /^ExponentPushToken\[/ } }),
    ]);
    const readiness = { dbConnected: true, cloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET), aiProviderConfigured: Boolean(process.env.AI_PROVIDER_API_KEY || process.env.OPENAI_API_KEY), corsConfigured: Boolean(process.env.CORS_ORIGINS), nodeEnv: process.env.NODE_ENV || "development", pushTokenSessions: pushSessions, pendingTopups, pendingKyc, productCommission: productCommission[0] || { seller: 0, buyer: 0, deals: 0 }, checks: ["Render backend /ready dbConnected true", "Render frontend Static Site refresh 404 nahi", "Atlas Render outbound ranges added", "Cloudinary photo upload live", "Real phone push notification"] };
    res.status(200).json({ success: true, readiness });
  } catch (error) { handleError(res, error, "Launch readiness load nahi ho saki!"); }
};
