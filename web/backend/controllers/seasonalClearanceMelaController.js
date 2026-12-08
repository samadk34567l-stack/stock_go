const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const SeasonalMelaCampaign = require("../models/SeasonalMelaCampaign");
const handleError = require("../utils/handleError");
const { calculateFairBidFloor } = require("../utils/listingHelpers");

exports.enrollLotInSeasonalMela = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const { seasonType = "Ramzan_Eid_Bachat_Mela", extraMelaDiscountPercent = 10 } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id, status: "Active" });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh active lot nahi mili!" });

    const extraCut = Math.min(40, Math.max(5, Number(extraMelaDiscountPercent)));
    const melaSpecialPricePKR = Math.round(listing.askingClearancePrice * (1 - extraCut / 100));

    listing.askingClearancePrice = melaSpecialPricePKR;
    listing.minFairBidFloor = calculateFairBidFloor(melaSpecialPricePKR);
    await listing.save();

    const melaDoc = await SeasonalMelaCampaign.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        seasonType,
        extraMelaDiscountPercent: extraCut,
        melaSpecialPricePKR,
        city: req.user.city,
        isActive: true,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🌙 Lot '${seasonType}' mein shamil ho gayi! Special Mela Price: PKR ${melaSpecialPricePKR}.`,
      seasonalMelaEnrollment: melaDoc,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getSeasonalMelaFeed = async (req, res) => {
  try {
    const { seasonType, city } = req.query || {};
    const filter = { isActive: true };
    if (seasonType) filter.seasonType = seasonType;
    if (city) {
      const safeCity = String(city).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.city = new RegExp(`^${safeCity}$`, "i");
    }

    const melaLots = await SeasonalMelaCampaign.find(filter)
      .populate("listing", "title category stockType conditionGrade totalCartons availableCartons originalWholesaleValue askingClearancePrice urgencyBadge")
      .populate("seller", "city area shopCategory ratingAverage")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      count: melaLots.length,
      seasonalMelaDeals: melaLots,
    });
  } catch (error) {
    handleError(res, error);
  }
};
