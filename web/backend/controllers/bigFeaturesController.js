const mongoose = require("mongoose");
const AutoBid = require("../models/AutoBid");
const FreightQuote = require("../models/FreightQuote");
const Listing = require("../models/Listing");
const ShopFollow = require("../models/ShopFollow");
const ShopRatingReview = require("../models/ShopRatingReview");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const { applyAutoBids, estimateFreight, manifestSummary, parseManifestItems } = require("../utils/bigFeatures");
const { createNotification } = require("../utils/engagement");

const isId = (value) => mongoose.Types.ObjectId.isValid(String(value || ""));

const publicShop = (user) => ({
  _id: user._id,
  shopName: user.shopName,
  ownerName: user.ownerName,
  city: user.city,
  area: user.area,
  role: user.role,
  kycStatus: user.kycStatus,
  shopCategory: user.shopCategory,
  isOfficialBrandFactory: user.isOfficialBrandFactory,
  officialBrandTitle: user.officialBrandTitle,
  ratingAverage: user.ratingAverage || 5,
  ratingCount: user.ratingCount || 0,
  completedDealsCount: user.completedDealsCount || 0,
});

exports.getManifest = async (req, res) => {
  try {
    if (!isId(req.params.listingId)) return res.status(400).json({ success: false, message: "Listing ID sahi nahi hai!" });
    const listing = await Listing.findById(req.params.listingId).select("title palletType manifestItems seller askingClearancePrice originalWholesaleValue");
    if (!listing) return res.status(404).json({ success: false, message: "Lot nahi mili!" });
    res.status(200).json({ success: true, listingId: listing._id, title: listing.title, ...manifestSummary(listing) });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateManifest = async (req, res) => {
  try {
    if (!isId(req.params.listingId)) return res.status(400).json({ success: false, message: "Listing ID sahi nahi hai!" });
    const listing = await Listing.findOne({ _id: req.params.listingId, seller: req.user._id });
    if (!listing && req.user.role !== "admin") return res.status(404).json({ success: false, message: "Aap ki lot nahi mili!" });
    const target = listing || (await Listing.findById(req.params.listingId));
    target.palletType = String(req.body?.palletType || target.palletType || "").trim();
    target.manifestItems = parseManifestItems(req.body?.manifestItems || req.body?.manifestText || []);
    await target.save();
    res.status(200).json({ success: true, message: "Pallet manifest save ho gaya hai.", listingId: target._id, ...manifestSummary(target) });
  } catch (error) {
    handleError(res, error);
  }
};

exports.setAutoBid = async (req, res) => {
  try {
    const { listingId, maxBidPKR, incrementPKR } = req.body || {};
    if (!isId(listingId)) return res.status(400).json({ success: false, message: "Listing ID sahi nahi hai!" });
    const maxBid = Number(maxBidPKR);
    if (!Number.isFinite(maxBid) || maxBid <= 0) return res.status(400).json({ success: false, message: "Max bid sahi number likhein!" });
    const listing = await Listing.findById(listingId);
    if (!listing || listing.status !== "Active") return res.status(404).json({ success: false, message: "Lot active nahi hai!" });
    if (String(listing.seller) === String(req.user._id)) return res.status(400).json({ success: false, message: "Seller apni lot par auto-bid nahi laga sakta!" });
    if (!listing.isFlashAuction) return res.status(400).json({ success: false, message: "Is lot par auction active nahi hai!" });
    if (maxBid < listing.minFairBidFloor) return res.status(400).json({ success: false, message: `Max bid floor PKR ${listing.minFairBidFloor} se kam nahi ho sakti!` });

    const autoBid = await AutoBid.findOneAndUpdate(
      { listing: listing._id, bidder: req.user._id },
      { maxBidPKR: maxBid, incrementPKR: Math.max(100, Number(incrementPKR || listing.minBidIncrementPKR || 1000)), isActive: true },
      { upsert: true, new: true }
    );
    const placed = await applyAutoBids(listing._id);
    res.status(201).json({ success: true, message: placed ? "Auto-bid set ho gayi aur bid lag gayi." : "Auto-bid set ho gayi hai.", autoBid, placed });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMyAutoBids = async (req, res) => {
  try {
    const autoBids = await AutoBid.find({ bidder: req.user._id }).populate("listing", "title highestBidPKR auctionEndsAt status").sort({ createdAt: -1 });
    res.status(200).json({ success: true, autoBids });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createFreightQuote = async (req, res) => {
  try {
    const body = req.body || {};
    const fromCity = String(body.fromCity || req.user.city || "").trim();
    const toCity = String(body.toCity || "").trim();
    const cartons = Number(body.cartons || 1);
    if (!fromCity || !toCity || !Number.isFinite(cartons) || cartons < 1) {
      return res.status(400).json({ success: false, message: "From city, to city aur cartons zaroori hain!" });
    }
    const estimate = estimateFreight({ fromCity, toCity, cartons, weightKg: body.weightKg, vehicleType: body.vehicleType });
    const quote = await FreightQuote.create({
      user: req.user._id,
      listing: isId(body.listingId) ? body.listingId : null,
      fromCity,
      toCity,
      cartons,
      weightKg: Number(body.weightKg || 0),
      vehicleType: String(body.vehicleType || "Suzuki").trim(),
      ...estimate,
    });
    res.status(201).json({ success: true, message: "Freight quote tayyar hai.", freightQuote: quote });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getStorefronts = async (req, res) => {
  try {
    const filter = { isBanned: false, role: { $ne: "admin" } };
    if (req.query.brandOnly === "true") filter.$or = [{ isOfficialBrandFactory: true }, { role: "corporate_brand_factory" }];
    if (req.query.city) filter.city = new RegExp(`^${String(req.query.city).trim()}$`, "i");
    if (req.query.category) filter.shopCategory = req.query.category;
    const shops = await User.find(filter).sort({ isOfficialBrandFactory: -1, completedDealsCount: -1, ratingAverage: -1 }).limit(50);
    const storefronts = await Promise.all(
      shops.map(async (shop) => {
        const [activeListings, followers] = await Promise.all([
          Listing.countDocuments({ seller: shop._id, status: "Active" }),
          ShopFollow.countDocuments({ shop: shop._id }),
        ]);
        return { ...publicShop(shop), activeListings, followers };
      })
    );
    res.status(200).json({ success: true, storefronts });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getStorefront = async (req, res) => {
  try {
    if (!isId(req.params.userId)) return res.status(400).json({ success: false, message: "Shop ID sahi nahi hai!" });
    const shop = await User.findById(req.params.userId);
    if (!shop) return res.status(404).json({ success: false, message: "Storefront nahi mila!" });
    const [listings, reviews, followers, following] = await Promise.all([
      Listing.find({ seller: shop._id, status: "Active" }).sort({ createdAt: -1 }).limit(30),
      ShopRatingReview.find({ reviewedShop: shop._id }).sort({ createdAt: -1 }).limit(10),
      ShopFollow.countDocuments({ shop: shop._id }),
      ShopFollow.exists({ follower: req.user._id, shop: shop._id }),
    ]);
    res.status(200).json({ success: true, storefront: { ...publicShop(shop), followers, isFollowing: Boolean(following), listings, reviews } });
  } catch (error) {
    handleError(res, error);
  }
};

exports.followShop = async (req, res) => {
  try {
    if (!isId(req.params.userId)) return res.status(400).json({ success: false, message: "Shop ID sahi nahi hai!" });
    if (String(req.params.userId) === String(req.user._id)) return res.status(400).json({ success: false, message: "Apni shop ko follow nahi kar sakte!" });
    const shop = await User.findById(req.params.userId);
    if (!shop) return res.status(404).json({ success: false, message: "Shop nahi mili!" });
    const follow = await ShopFollow.findOneAndUpdate({ follower: req.user._id, shop: shop._id }, {}, { upsert: true, new: true });
    await createNotification({ recipient: shop._id, alertType: "Deal_Update", title: "New follower", message: `${req.user.shopName} ne aap ki shop follow ki.` });
    res.status(201).json({ success: true, message: "Shop follow ho gayi hai.", follow });
  } catch (error) {
    handleError(res, error);
  }
};

exports.unfollowShop = async (req, res) => {
  try {
    await ShopFollow.findOneAndDelete({ follower: req.user._id, shop: req.params.userId });
    res.status(200).json({ success: true, message: "Shop unfollow ho gayi hai." });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getFollowing = async (req, res) => {
  try {
    const follows = await ShopFollow.find({ follower: req.user._id }).populate("shop", "shopName city area role kycStatus ratingAverage completedDealsCount").sort({ createdAt: -1 });
    res.status(200).json({ success: true, following: follows.map((follow) => follow.shop).filter(Boolean) });
  } catch (error) {
    handleError(res, error);
  }
};

const LiveSellingSession = require("../models/LiveSellingSession");
const LotReel = require("../models/LotReel");
const RfqQuote = require("../models/RfqQuote");
const SavedLot = require("../models/SavedLot");
const WantedDemand = require("../models/WantedDemand");

const auctionCard = (listing, now) => ({
  listingId: listing._id,
  title: listing.title,
  category: listing.category,
  auctionEndsAt: listing.auctionEndsAt,
  secondsRemaining: Math.max(0, Math.floor((new Date(listing.auctionEndsAt).getTime() - now.getTime()) / 1000)),
  currentHighestBidPKR: listing.highestBidPKR || listing.minFairBidFloor,
  nextMinimumRequiredBidPKR: (listing.highestBidPKR || listing.minFairBidFloor) + (listing.minBidIncrementPKR || 1000),
  sellerCity: listing.seller?.city,
  sellerArea: listing.seller?.area,
});

exports.getAuctionCalendar = async (req, res) => {
  try {
    const now = new Date();
    const auctions = await Listing.find({ status: "Active", isFlashAuction: true, auctionEndsAt: { $gt: now } })
      .populate("seller", "city area shopCategory")
      .sort({ auctionEndsAt: 1 })
      .limit(100);
    const cards = auctions.map((listing) => auctionCard(listing, now));
    const liveSessions = await LiveSellingSession.find({ status: { $in: ["Scheduled", "Live"] }, startsAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } })
      .populate("seller", "shopName city area")
      .populate("listing", "title askingClearancePrice auctionEndsAt")
      .sort({ startsAt: 1 })
      .limit(50);
    res.status(200).json({
      success: true,
      endingSoon: cards.filter((card) => card.secondsRemaining <= 24 * 60 * 60),
      upcoming: cards.filter((card) => card.secondsRemaining > 24 * 60 * 60),
      liveSellingSessions: liveSessions,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createRfqQuote = async (req, res) => {
  try {
    if (!isId(req.params.demandId)) return res.status(400).json({ success: false, message: "RFQ ID sahi nahi hai!" });
    const demand = await WantedDemand.findById(req.params.demandId);
    if (!demand || demand.status !== "Open") return res.status(404).json({ success: false, message: "RFQ demand open nahi hai!" });
    if (String(demand.buyer) === String(req.user._id)) return res.status(400).json({ success: false, message: "Buyer apni RFQ par quote nahi de sakta!" });
    const quotePricePKR = Number(req.body?.quotePricePKR);
    const cartons = Number(req.body?.cartons || demand.neededCartons);
    if (!Number.isFinite(quotePricePKR) || quotePricePKR <= 0 || !Number.isFinite(cartons) || cartons < 1) {
      return res.status(400).json({ success: false, message: "Quote price aur cartons sahi likhein!" });
    }
    const quote = await RfqQuote.create({
      demand: demand._id,
      seller: req.user._id,
      quotePricePKR,
      cartons,
      message: String(req.body?.message || "").trim(),
      listing: isId(req.body?.listingId) ? req.body.listingId : null,
    });
    await createNotification({ recipient: demand.buyer, alertType: "Deal_Update", title: "RFQ quote aya", message: `${req.user.shopName} ne ${demand.title} par PKR ${quotePricePKR} quote diya.` });
    res.status(201).json({ success: true, message: "RFQ quote bhej diya gaya hai.", quote });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getRfqQuotes = async (req, res) => {
  try {
    const demand = await WantedDemand.findById(req.params.demandId);
    if (!demand) return res.status(404).json({ success: false, message: "RFQ demand nahi mili!" });
    const filter = { demand: demand._id };
    if (String(demand.buyer) !== String(req.user._id) && req.user.role !== "admin") filter.seller = req.user._id;
    const quotes = await RfqQuote.find(filter).populate("seller", "shopName city area ratingAverage").sort({ quotePricePKR: 1 });
    res.status(200).json({ success: true, demand, quotes });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateRfqQuoteStatus = async (req, res) => {
  try {
    const quote = await RfqQuote.findById(req.params.quoteId).populate("demand");
    if (!quote) return res.status(404).json({ success: false, message: "Quote nahi mila!" });
    if (String(quote.demand.buyer) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ success: false, message: "Sirf buyer quote accept/reject kar sakta hai!" });
    quote.status = req.body?.status === "Accepted" ? "Accepted" : "Rejected";
    await quote.save();
    if (quote.status === "Accepted") await WantedDemand.findByIdAndUpdate(quote.demand._id, { status: "Fulfilled" });
    res.status(200).json({ success: true, message: `Quote ${quote.status} ho gaya hai.`, quote });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createLotReel = async (req, res) => {
  try {
    if (!isId(req.body?.listingId)) return res.status(400).json({ success: false, message: "Listing ID sahi nahi hai!" });
    const listing = await Listing.findOne({ _id: req.body.listingId, seller: req.user._id });
    if (!listing && req.user.role !== "admin") return res.status(404).json({ success: false, message: "Aap ki lot nahi mili!" });
    const mediaUrl = String(req.body?.mediaUrl || listing?.liveBatchImages?.[0] || "").trim();
    if (!mediaUrl) return res.status(400).json({ success: false, message: "Photo/video URL zaroori hai!" });
    const isStory = req.body?.isStory === true || req.body?.isStory === "true";
    const reel = await LotReel.create({
      listing: listing._id,
      seller: listing.seller,
      mediaUrl,
      mediaType: req.body?.mediaType === "video" ? "video" : "photo",
      caption: String(req.body?.caption || listing.title).trim(),
      isStory,
      expiresAt: isStory ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null,
    });
    res.status(201).json({ success: true, message: isStory ? "Lot story lag gayi hai." : "Lot reel lag gayi hai.", reel });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getLotReels = async (req, res) => {
  try {
    const now = new Date();
    const filter = { $or: [{ isStory: false }, { expiresAt: { $gt: now } }] };
    if (req.query.listingId && isId(req.query.listingId)) filter.listing = req.query.listingId;
    const reels = await LotReel.find(filter).populate("listing", "title askingClearancePrice category").populate("seller", "shopName city area").sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, reels });
  } catch (error) {
    handleError(res, error);
  }
};

exports.likeLotReel = async (req, res) => {
  try {
    const reel = await LotReel.findById(req.params.reelId);
    if (!reel) return res.status(404).json({ success: false, message: "Reel nahi mili!" });
    reel.viewsCount = Number(reel.viewsCount || 0) + 1;
    if (!reel.likedBy.some((id) => String(id) === String(req.user._id))) reel.likedBy.push(req.user._id);
    await reel.save();
    res.status(200).json({ success: true, message: "Reel like ho gayi hai.", reel });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createLiveSellingSession = async (req, res) => {
  try {
    const title = String(req.body?.title || "").trim();
    if (!title) return res.status(400).json({ success: false, message: "Live selling title zaroori hai!" });
    const session = await LiveSellingSession.create({
      seller: req.user._id,
      listing: isId(req.body?.listingId) ? req.body.listingId : null,
      title,
      description: String(req.body?.description || "").trim(),
      streamUrl: String(req.body?.streamUrl || "").trim(),
      startsAt: req.body?.startsAt ? new Date(req.body.startsAt) : new Date(),
      status: req.body?.startNow ? "Live" : "Scheduled",
      startedAt: req.body?.startNow ? new Date() : null,
    });
    res.status(201).json({ success: true, message: "Live selling session ban gaya hai.", session });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getLiveSellingSessions = async (req, res) => {
  try {
    const sessions = await LiveSellingSession.find({ status: { $in: ["Scheduled", "Live"] } })
      .populate("seller", "shopName city area ratingAverage")
      .populate("listing", "title askingClearancePrice highestBidPKR auctionEndsAt isFlashAuction")
      .sort({ startsAt: 1 })
      .limit(50);
    res.status(200).json({ success: true, sessions });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateLiveSellingSession = async (req, res) => {
  try {
    const session = await LiveSellingSession.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ success: false, message: "Live session nahi mila!" });
    if (req.params.action === "join") {
      if (!session.viewers.some((id) => String(id) === String(req.user._id))) session.viewers.push(req.user._id);
    } else {
      if (String(session.seller) !== String(req.user._id) && req.user.role !== "admin") return res.status(403).json({ success: false, message: "Sirf seller live start/end kar sakta hai!" });
      if (req.params.action === "start") { session.status = "Live"; session.startedAt = new Date(); }
      if (req.params.action === "end") { session.status = "Ended"; session.endedAt = new Date(); }
    }
    await session.save();
    res.status(200).json({ success: true, message: "Live selling session update ho gaya hai.", session });
  } catch (error) {
    handleError(res, error);
  }
};

exports.saveLot = async (req, res) => {
  try {
    if (!isId(req.params.listingId)) return res.status(400).json({ success: false, message: "Listing ID sahi nahi hai!" });
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Lot nahi mili!" });
    const saved = await SavedLot.findOneAndUpdate({ user: req.user._id, listing: listing._id }, {}, { upsert: true, new: true });
    await Listing.findByIdAndUpdate(listing._id, { $addToSet: { watchers: req.user._id } });
    res.status(201).json({ success: true, message: "Lot save ho gayi hai.", saved });
  } catch (error) {
    handleError(res, error);
  }
};

exports.unsaveLot = async (req, res) => {
  try {
    await SavedLot.findOneAndDelete({ user: req.user._id, listing: req.params.listingId });
    res.status(200).json({ success: true, message: "Lot saved list se hata di gayi hai." });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getSavedLots = async (req, res) => {
  try {
    const saved = await SavedLot.find({ user: req.user._id }).populate("listing").sort({ createdAt: -1 });
    res.status(200).json({ success: true, savedLots: saved.map((item) => item.listing).filter(Boolean) });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getShareLot = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.listingId).populate("seller", "shopName city area");
    if (!listing) return res.status(404).json({ success: false, message: "Lot nahi mili!" });
    const text = `StockGo Lot: ${listing.title}\nPrice: PKR ${listing.askingClearancePrice}\nCartons: ${listing.availableCartons}\nSeller: ${listing.seller?.shopName || "Verified Seller"}, ${listing.seller?.area || ""}, ${listing.seller?.city || ""}\nListing ID: ${listing._id}`;
    res.status(200).json({ success: true, shareText: text, whatsappUrl: `https://wa.me/?text=${encodeURIComponent(text)}` });
  } catch (error) {
    handleError(res, error);
  }
};
