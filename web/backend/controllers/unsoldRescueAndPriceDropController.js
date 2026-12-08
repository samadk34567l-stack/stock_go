const Listing = require("../models/Listing");
const User = require("../models/User");
const { emitToRoom } = require("../config/socket");
const handleError = require("../utils/handleError");
const { calculateFairBidFloor, calculateDaysUntilExpiry } = require("../utils/listingHelpers");
const { createNotification } = require("../utils/engagement");

exports.runUnsoldStockRescueFunnel = async (req, res) => {
  try {
    const activeListings = await Listing.find({ status: "Active" });
    const now = new Date();
    let updatedCount = 0;

    for (const lot of activeListings) {
      const daysSinceListed = Math.floor((now - new Date(lot.createdAt)) / (1000 * 60 * 60 * 24));
      const daysUntilExp = calculateDaysUntilExpiry(lot.expiryDate);
      let newStage = lot.clearanceStage;

      if (daysUntilExp !== null && daysUntilExp <= 20 && daysUntilExp >= 15) {
        newStage = "Stage_3_FlashPool";
      } else if (daysSinceListed >= 10 && lot.clearanceStage === "Stage_1_PriceDrop") {
        newStage = "Stage_2_BarterPriority";
        lot.acceptsBarter = true;
      } else if (daysSinceListed >= 7 && lot.clearanceStage === "Stage_0_Normal") {
        newStage = "Stage_1_PriceDrop";
      }

      if (newStage !== lot.clearanceStage) {
        lot.clearanceStage = newStage;
        await lot.save();
        updatedCount++;
      }
    }

    res.status(200).json({
      success: true,
      message: `3-Stage Rescue Funnel mukammal! ${updatedCount} unsold lots ko agle clearance stage mein promote kar diya gaya.`,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.applyTenPercentPriceDrop = async (req, res) => {
  try {
    const { id } = req.params || {};
    const listing = await Listing.findOne({ _id: id, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh lot nahi mili!" });

    const newAskingPrice = Math.round(listing.askingClearancePrice * 0.9);
    listing.askingClearancePrice = newAskingPrice;
    listing.minFairBidFloor = calculateFairBidFloor(newAskingPrice);
    listing.clearanceStage = "Stage_1_PriceDrop";
    await listing.save();

    const cityShopFilter = {
      _id: { $ne: req.user._id },
      city: req.user.city,
      kycStatus: "Approved",
      isBanned: false,
      role: { $in: ["verified_shopkeeper", "bulk_liquidator", "corporate_brand_factory"] },
    };
    if (listing.category === "Medical") cityShopFilter.hasDrugLicense = true;

    const targetShops = await User.find(cityShopFilter).limit(50).select("_id");
    const targetIds = new Set(targetShops.map((s) => String(s._id)));
    (listing.watchers || []).forEach((wId) => targetIds.add(String(wId)));
    targetIds.delete(String(req.user._id));

    const alertPayload = {
      listingId: listing._id,
      title: listing.title,
      category: listing.category,
      newPrice: newAskingPrice,
      message: `Hot Price Drop Alert (${req.user.city}): '${listing.title}' par 10% mazeed discount lag gaya! Nayi Asking Price: PKR ${newAskingPrice}.`,
      createdAt: new Date(),
    };

    if (targetIds.size > 0) {
      const idsArray = Array.from(targetIds);
      await User.updateMany(
        { _id: { $in: idsArray } },
        { $push: { hotDropAlerts: { $each: [alertPayload], $slice: -25 } } }
      );
      idsArray.forEach((uid) => emitToRoom(`user:${uid}`, "live_price_drop_alert", alertPayload));
      await Promise.all(idsArray.map((uid) => createNotification({ recipient: uid, alertType: "Price_Drop_10Percent", title: "Price drop alert", message: alertPayload.message, category: listing.category, relatedListing: listing._id, newPricePKR: newAskingPrice })));
    }
    emitToRoom(`city:${String(req.user.city || "").toLowerCase()}`, "live_price_drop_alert", alertPayload);

    res.status(200).json({
      success: true,
      message: `Hot Price Drop Applied! Qeemat 10% kam ho gayi aur ${targetIds.size} local dukandaron ko Live Socket Alert bhej diya gaya.`,
      newAskingClearancePrice: listing.askingClearancePrice,
      newMinFairBidFloor: listing.minFairBidFloor,
      notifiedShopsCount: targetIds.size,
    });
  } catch (error) {
    handleError(res, error);
  }
};
