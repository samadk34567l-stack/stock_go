const express = require("express");
const router = express.Router();
const {
  runUnsoldStockRescueFunnel,
  applyTenPercentPriceDrop,
} = require("../controllers/unsoldRescueAndPriceDropController");
const { configureAutoPriceDecay } = require("../controllers/autoPriceDecayController");
const {
  toggleWatchLot,
  getMyHotDropAlerts,
  boostListing,
} = require("../controllers/watchlistAndBoostController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/my/hot-alerts", protect, requireVerifiedShop, getMyHotDropAlerts);
router.post("/rescue-funnel/run", protect, runUnsoldStockRescueFunnel);
router.put("/:id/price-drop", protect, requireVerifiedShop, applyTenPercentPriceDrop);
router.put("/:id/auto-decay", protect, requireVerifiedShop, configureAutoPriceDecay);
router.post("/:id/watch", protect, requireVerifiedShop, toggleWatchLot);
router.put("/:id/boost", protect, requireVerifiedShop, boostListing);

module.exports = router;
