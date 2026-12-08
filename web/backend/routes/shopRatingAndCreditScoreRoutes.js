const express = require("express");
const router = express.Router();
const { rateCompletedDeal } = require("../controllers/rateCompletedDealController");
const { getB2BCreditScoreReport } = require("../controllers/b2bCreditScoreController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/dashboard/credit-score", protect, requireVerifiedShop, getB2BCreditScoreReport);
router.post("/:proposalId/rate", protect, requireVerifiedShop, rateCompletedDeal);

module.exports = router;
