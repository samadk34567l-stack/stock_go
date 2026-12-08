const User = require("../models/User");
const WantedDemand = require("../models/WantedDemand");
const Notification = require("../models/Notification");
const handleError = require("../utils/handleError");

exports.postWantedStockRequest = async (req, res) => {
  try {
    const { title, category, neededCartons, requiredCartons, maxBudgetPKR, acceptsNearExpiry } = req.body || {};
    const cartonsCount = Number(neededCartons || requiredCartons);

    if (!title || !category || !cartonsCount || !maxBudgetPKR) {
      return res.status(400).json({
        success: false,
        message: "title, category, neededCartons aur maxBudgetPKR dena zaroori hai!",
      });
    }
    if (category === "Medical" && !req.user.hasDrugLicense && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Pharma Lock: Medicine ki demand post karne ke liye Drug License hona zaroori hai!",
      });
    }

    const matchingSellers = await User.find({
      _id: { $ne: req.user._id }, city: req.user.city, shopCategory: category, kycStatus: "Approved", isBanned: false,
    }).limit(50).select("_id");

    const createdDemand = await WantedDemand.create({
      buyer: req.user._id, title: String(title).trim(), category, neededCartons: cartonsCount,
      maxBudgetPKR: Number(maxBudgetPKR),
      acceptsNearExpiry: acceptsNearExpiry !== undefined ? Boolean(acceptsNearExpiry) : true,
      city: req.user.city, area: req.user.area, notifiedSellersCount: matchingSellers.length, status: "Open",
    });

    req.user.wantedStockRequests = req.user.wantedStockRequests || [];
    req.user.wantedStockRequests.push({
      title: createdDemand.title, category: createdDemand.category, neededCartons: createdDemand.neededCartons,
      maxBudgetPKR: createdDemand.maxBudgetPKR, acceptsNearExpiry: createdDemand.acceptsNearExpiry,
      city: createdDemand.city, area: createdDemand.area, status: "Open", createdAt: createdDemand.createdAt,
    });
    await req.user.save();

    if (matchingSellers.length > 0) {
      const msg = `Buyer Demand Alert (${req.user.area}, ${req.user.city}): '${createdDemand.title}' (${createdDemand.neededCartons} cartons, Budget PKR ${createdDemand.maxBudgetPKR}) chahiye!`;
      await Notification.insertMany(
        matchingSellers.map((s) => ({
          recipient: s._id, alertType: "Buyer_Wanted_Demand", title: createdDemand.title,
          category: createdDemand.category, message: msg, newPricePKR: createdDemand.maxBudgetPKR,
        }))
      );
      await User.updateMany(
        { _id: { $in: matchingSellers.map((s) => s._id) } },
        { $push: { hotDropAlerts: { $each: [{ listingId: null, title: createdDemand.title, category: createdDemand.category, message: msg, createdAt: new Date() }], $slice: -25 } } }
      );
    }

    res.status(201).json({
      success: true,
      message: `Aap ki Stock Demand post ho gayi aur ${matchingSellers.length} local ${category} Sellers ko alert bhej diya gaya!`,
      notifiedSellersCount: matchingSellers.length,
      demand: createdDemand,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getWantedStockBoard = async (req, res) => {
  try {
    const { category, city } = req.query || {};
    const filter = { status: "Open" };
    if (category) filter.category = category;
    if (city) {
      const safeCity = String(city).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.city = new RegExp(`^${safeCity}$`, "i");
    }

    const demands = await WantedDemand.find(filter)
      .populate("buyer", "shopCategory city area ratingAverage completedDealsCount")
      .sort({ createdAt: -1 }).limit(100).lean();

    const board = demands.map((reqItem) => ({
      demandId: reqItem._id, title: reqItem.title, category: reqItem.category,
      neededCartons: reqItem.neededCartons, maxBudgetPKR: reqItem.maxBudgetPKR,
      acceptsNearExpiry: reqItem.acceptsNearExpiry, createdAt: reqItem.createdAt,
      maskedBuyerInfo: {
        displayTitle: `Verified ${reqItem.buyer?.shopCategory || reqItem.category} Buyer • ${reqItem.area}, ${reqItem.city}`,
        ratingAverage: reqItem.buyer?.ratingAverage || 5.0,
        completedDealsCount: reqItem.buyer?.completedDealsCount || 0,
      },
    }));

    res.status(200).json({ success: true, count: board.length, wantedDemands: board });
  } catch (error) {
    handleError(res, error);
  }
};
