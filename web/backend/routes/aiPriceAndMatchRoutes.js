const express = require("express");
const router = express.Router();
const { predictFairClearancePrice } = require("../controllers/aiPricePredictorController");
const { getAIBarterAndBuyerRecommendations } = require("../controllers/aiBuyerAndBarterMatchController");
const { runDynamicPricingAINotifications } = require("../controllers/aiDynamicPricingAlertController");
const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.post("/predict-price", optionalAuth, predictFairClearancePrice);
router.post("/ai-dynamic-pricing/run", protect, requireVerifiedShop, runDynamicPricingAINotifications);
router.get("/:id/ai-recommendations", protect, requireVerifiedShop, getAIBarterAndBuyerRecommendations);

module.exports = router;
