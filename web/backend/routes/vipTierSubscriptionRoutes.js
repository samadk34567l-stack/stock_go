const express = require("express");
const router = express.Router();
const { subscribeVipSaaSPlan, getVipEarlyAccessFeed } = require("../controllers/vipTierSubscriptionController");
const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.post("/subscribe", protect, requireVerifiedShop, subscribeVipSaaSPlan);
router.get("/early-access-feed", optionalAuth, getVipEarlyAccessFeed);

module.exports = router;

