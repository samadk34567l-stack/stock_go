const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { tagListingWithOrderBooker, claimOrderBookerDealCommission, getBookerCommissionEarnings } = require("../controllers/mandiBookerCommissionController");

router.get("/earnings", protect, getBookerCommissionEarnings);
router.post("/tag-listing", protect, tagListingWithOrderBooker);
router.post("/tag-listing/:listingId", protect, tagListingWithOrderBooker);
router.post("/claim-commission", protect, claimOrderBookerDealCommission);
router.post("/claim-commission/:proposalId", protect, claimOrderBookerDealCommission);

module.exports = router;
