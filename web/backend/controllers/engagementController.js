const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const MandiZimanatVouch = require("../models/MandiZimanatVouch");
const Notification = require("../models/Notification");
const PartialPickupTrip = require("../models/PartialPickupTrip");
const Proposal = require("../models/Proposal");
const ReferralReward = require("../models/ReferralReward");
const ShopRatingReview = require("../models/ShopRatingReview");
const SmartAlert = require("../models/SmartAlert");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const { cityPoint, createNotification, discountPercent, normalize } = require("../utils/engagement");

const isId = (value) => mongoose.Types.ObjectId.isValid(String(value || ""));

const publicUser = (user) => ({
  _id: user._id,
  shopName: user.shopName,
  ownerName: user.ownerName,
  email: user.email,
  phone: user.phone,
  city: user.city,
  area: user.area,
  role: user.role,
  kycStatus: user.kycStatus,
  shopCategory: user.shopCategory,
  completedDealsCount: user.completedDealsCount || 0,
  ratingAverage: user.ratingAverage || 5,
  ratingCount: user.ratingCount || 0,
  referralCode: user.referralCode,
  referralPoints: user.referralPoints || 0,
  isVerified: user.kycStatus === "Approved",
});

exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(100);
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
    res.status(200).json({ success: true, unreadCount, notifications });
  } catch (error) {
    handleError(res, error);
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ success: false, message: "Notification nahi mili!" });
    res.status(200).json({ success: true, message: "Notification read mark ho gayi.", notification });
  } catch (error) {
    handleError(res, error);
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
    res.status(200).json({ success: true, message: "Saari notifications read mark ho gayi hain.", unreadCount: 0 });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getSmartAlerts = async (req, res) => {
  try {
    const smartAlerts = await SmartAlert.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, smartAlerts });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createSmartAlert = async (req, res) => {
  try {
    const body = req.body || {};
    const smartAlert = await SmartAlert.create({
      user: req.user._id,
      title: String(body.title || "Smart Alert").trim(),
      category: String(body.category || "").trim(),
      city: String(body.city || "").trim(),
      area: String(body.area || "").trim(),
      keyword: String(body.keyword || "").trim(),
      maxPricePKR: body.maxPricePKR ? Number(body.maxPricePKR) : null,
      minDiscountPercent: body.minDiscountPercent ? Number(body.minDiscountPercent) : 0,
      isActive: body.isActive !== false && body.isActive !== "false",
    });
    res.status(201).json({ success: true, message: "Smart Alert save ho gaya hai.", smartAlert });
  } catch (error) {
    handleError(res, error);
  }
};

exports.toggleSmartAlert = async (req, res) => {
  try {
    const alert = await SmartAlert.findOne({ _id: req.params.id, user: req.user._id });
    if (!alert) return res.status(404).json({ success: false, message: "Smart Alert nahi mila!" });
    alert.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !alert.isActive;
    await alert.save();
    res.status(200).json({ success: true, message: "Smart Alert update ho gaya hai.", smartAlert: alert });
  } catch (error) {
    handleError(res, error);
  }
};

exports.deleteSmartAlert = async (req, res) => {
  try {
    const alert = await SmartAlert.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!alert) return res.status(404).json({ success: false, message: "Smart Alert nahi mila!" });
    res.status(200).json({ success: true, message: "Smart Alert delete ho gaya hai." });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getDealTracking = async (req, res) => {
  try {
    if (!isId(req.params.proposalId)) return res.status(400).json({ success: false, message: "Proposal ID sahi nahi hai!" });
    const proposal = await Proposal.findById(req.params.proposalId)
      .populate("targetListing", "title category askingClearancePrice originalWholesaleValue status")
      .populate("buyer", "shopName city area")
      .populate("seller", "shopName city area");
    if (!proposal) return res.status(404).json({ success: false, message: "Deal nahi mili!" });
    const isParticipant = [proposal.buyer?._id, proposal.seller?._id].some((id) => String(id) === String(req.user._id));
    if (!isParticipant && req.user.role !== "admin") return res.status(403).json({ success: false, message: "Is deal ki tracking sirf buyer/seller dekh sakte hain!" });

    const trips = await PartialPickupTrip.find({ proposal: proposal._id }).sort({ createdAt: 1 }).catch(() => []);
    const timeline = [
      { key: "proposal_created", title: "Proposal bheja gaya", status: "done", at: proposal.createdAt },
      { key: "seller_review", title: "Seller review", status: proposal.status === "Pending_Seller_Review" ? "current" : "done", at: proposal.updatedAt },
      { key: "counter_or_accept", title: proposal.status === "Countered_By_Seller" ? "Seller counter offer" : "Deal accept / fee stage", status: ["Countered_By_Seller", "Accepted_Awaiting_Fee", "GatePass_Active_48h", "Completed_Handover"].includes(proposal.status) ? "done" : "pending", at: proposal.updatedAt },
      { key: "contacts_unlock", title: "Contacts unlock", status: proposal.contactsUnlocked ? "done" : "pending", at: proposal.contactsUnlocked ? proposal.updatedAt : null },
      { key: "gatepass", title: "Gate-pass active", status: proposal.gatePassCode ? "done" : "pending", at: proposal.gatePassExpiresAt || null },
      ...trips.map((trip, index) => ({ key: `pickup_${index + 1}`, title: `Pickup trip ${index + 1}: ${trip.pickedCartons || trip.cartonsPicked || ""} cartons`, status: "done", at: trip.createdAt })),
      { key: "handover", title: "Handover complete", status: proposal.status === "Completed_Handover" ? "done" : proposal.status === "Rejected_On_Spot" ? "failed" : "pending", at: proposal.status === "Completed_Handover" ? proposal.updatedAt : null },
    ];

    res.status(200).json({ success: true, proposal, timeline, chatMessagesCount: proposal.chatMessages?.length || 0 });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getTrustProfile = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;
    if (!isId(userId)) return res.status(400).json({ success: false, message: "Shop ID sahi nahi hai!" });
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "Shop profile nahi mila!" });
    const [reviews, completedDeals, activeListings, vouches] = await Promise.all([
      ShopRatingReview.find({ reviewedShop: user._id }).sort({ createdAt: -1 }).limit(20).populate("reviewer", "shopName city"),
      Proposal.countDocuments({ $or: [{ buyer: user._id }, { seller: user._id }], status: "Completed_Handover" }),
      Listing.countDocuments({ seller: user._id, status: "Active" }),
      MandiZimanatVouch.countDocuments({ endorsedShop: user._id }).catch(() => 0),
    ]);
    const trustScore = Math.min(100, Math.round((user.kycStatus === "Approved" ? 35 : 10) + Math.min(25, completedDeals * 3) + Math.min(25, (user.ratingAverage || 5) * 5) + Math.min(15, vouches * 3)));
    res.status(200).json({
      success: true,
      trustProfile: {
        ...publicUser(user),
        completedDeals,
        activeListings,
        vouches,
        trustScore,
        badges: [user.kycStatus === "Approved" ? "Verified Shop" : "KYC Pending", completedDeals >= 5 ? "Trusted Trader" : "New Trader", user.isProWholesaler ? "Pro Wholesaler" : "Standard"],
        reviews,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getSellerAnalytics = async (req, res) => {
  try {
    const sellerId = req.user._id;
    const [listings, proposals] = await Promise.all([
      Listing.find({ seller: sellerId }),
      Proposal.find({ seller: sellerId }).populate("targetListing", "originalWholesaleValue totalCartons askingClearancePrice"),
    ]);
    const completed = proposals.filter((proposal) => proposal.status === "Completed_Handover");
    const totalViews = listings.reduce((sum, listing) => sum + Number(listing.viewsCount || 0), 0);
    const totalWatchers = listings.reduce((sum, listing) => sum + (listing.watchers?.length || 0), 0);
    const totalBidValue = proposals.reduce((sum, proposal) => sum + Number(proposal.offeredCashAmount || proposal.sellerCounterCashAmount || 0), 0);
    const estimatedMunafa = completed.reduce((sum, proposal) => {
      const listing = proposal.targetListing;
      if (!listing) return sum;
      const wholesaleShare = (Number(listing.originalWholesaleValue || 0) / Math.max(1, Number(listing.totalCartons || 1))) * Number(proposal.requestedCartons || 0);
      return sum + Math.max(0, wholesaleShare - Number(proposal.offeredCashAmount || 0));
    }, 0);
    res.status(200).json({
      success: true,
      sellerAnalytics: {
        totalListings: listings.length,
        activeListings: listings.filter((listing) => listing.status === "Active").length,
        soldOutListings: listings.filter((listing) => listing.status === "Sold_Out").length,
        totalViews,
        totalWatchers,
        proposalsReceived: proposals.length,
        completedDeals: completed.length,
        conversionPercent: proposals.length ? Math.round((completed.length / proposals.length) * 100) : 0,
        totalBidValuePKR: totalBidValue,
        estimatedMunafaPKR: Math.round(estimatedMunafa),
        topListings: listings
          .map((listing) => ({ _id: listing._id, title: listing.title, views: listing.viewsCount || 0, watchers: listing.watchers?.length || 0, discountPercent: discountPercent(listing), askingClearancePrice: listing.askingClearancePrice }))
          .sort((a, b) => b.views + b.watchers - (a.views + a.watchers))
          .slice(0, 5),
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getNearbyLots = async (req, res) => {
  try {
    const city = String(req.query.city || req.user.city || "").trim();
    const area = String(req.query.area || req.user.area || "").trim();
    const category = String(req.query.category || "").trim();
    const filter = { status: "Active", availableCartons: { $gt: 0 } };
    if (category) filter.category = category;
    const listings = await Listing.find(filter).populate("seller", "shopName city area kycStatus ratingAverage completedDealsCount").sort({ isFeaturedBoost: -1, createdAt: -1 }).limit(100);
    const ranked = listings
      .map((listing) => {
        const sellerCity = listing.seller?.city || "";
        const sellerArea = listing.seller?.area || "";
        const sameArea = area && normalize(area) === normalize(sellerArea);
        const sameCity = city && normalize(city) === normalize(sellerCity);
        return {
          listing,
          sellerCity,
          sellerArea,
          distanceRank: sameArea ? 0 : sameCity ? 1 : 2,
          distanceLabel: sameArea ? "Same area" : sameCity ? "Same city" : "Other city",
          mapPoint: cityPoint(sellerCity || city),
        };
      })
      .sort((a, b) => a.distanceRank - b.distanceRank || new Date(b.listing.createdAt) - new Date(a.listing.createdAt));
    res.status(200).json({ success: true, center: { city, area, ...cityPoint(city) }, nearbyLots: ranked });
  } catch (error) {
    handleError(res, error);
  }
};

const ensureReferralCode = async (user) => {
  if (user.referralCode) return user.referralCode;
  user.referralCode = `SG-${String(user.city || "PK").slice(0, 3).toUpperCase()}-${String(user._id).slice(-5).toUpperCase()}`;
  await user.save();
  return user.referralCode;
};

exports.getMyReferrals = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const referralCode = await ensureReferralCode(user);
    const rewards = await ReferralReward.find({ $or: [{ referrer: user._id }, { referredUser: user._id }] }).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, referralCode, referralPoints: user.referralPoints || 0, referralRewardsEarnedCount: user.referralRewardsEarnedCount || 0, rewards });
  } catch (error) {
    handleError(res, error);
  }
};

exports.applyReferralCode = async (req, res) => {
  try {
    const code = String(req.body?.referralCode || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ success: false, message: "Referral code likhein!" });
    const user = await User.findById(req.user._id);
    if (user.referredBy) return res.status(400).json({ success: false, message: "Aap pehle hi referral code use kar chuke hain!" });
    const referrer = await User.findOne({ referralCode: code });
    if (!referrer || String(referrer._id) === String(user._id)) return res.status(404).json({ success: false, message: "Referral code sahi nahi hai!" });
    const existing = await ReferralReward.findOne({ referredUser: user._id });
    if (existing) return res.status(400).json({ success: false, message: "Referral reward pehle hi mil chuka hai!" });

    user.referredBy = referrer._id;
    user.referralPoints = Number(user.referralPoints || 0) + 50;
    referrer.referralPoints = Number(referrer.referralPoints || 0) + 100;
    referrer.referralRewardsEarnedCount = Number(referrer.referralRewardsEarnedCount || 0) + 1;
    await Promise.all([user.save(), referrer.save()]);
    const reward = await ReferralReward.create({ referrer: referrer._id, referredUser: user._id, referralCode: code });
    await createNotification({ recipient: referrer._id, alertType: "Referral_Reward", title: "Referral reward mil gaya", message: `${user.shopName} ne aap ka referral code use kiya. 100 points add ho gaye.` });
    res.status(201).json({ success: true, message: "Referral code apply ho gaya. Aap ko 50 points mile.", reward, referralPoints: user.referralPoints });
  } catch (error) {
    handleError(res, error);
  }
};
