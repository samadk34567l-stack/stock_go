const express = require("express");
const router = express.Router();
const { getCorporateAndFactoryOutletFeed } = require("../controllers/brandFactoryFeedController");
const { executeBrandBatchRecall } = require("../controllers/brandBatchRecallController");
const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/corporate-factory/feed", optionalAuth, getCorporateAndFactoryOutletFeed);
router.post("/brand-recall/execute", protect, requireVerifiedShop, executeBrandBatchRecall);

module.exports = router;
