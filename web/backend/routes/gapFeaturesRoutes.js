const express = require("express");
const router = express.Router();
const c = require("../controllers/gapFeaturesController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/overview", protect, requireVerifiedShop, c.getGapOverview);
router.post("/sale-controls/:listingId", protect, requireVerifiedShop, c.updateSaleControls);
router.post("/manifest-claims", protect, requireVerifiedShop, c.createManifestClaim);
router.get("/manifest-claims", protect, requireVerifiedShop, c.getManifestClaims);
router.post("/watchlist", protect, requireVerifiedShop, c.createWatchlist);
router.get("/watchlist", protect, requireVerifiedShop, c.getWatchlist);
router.post("/donation-routes", protect, requireVerifiedShop, c.createDonationRoute);
router.post("/photo-drafts", protect, requireVerifiedShop, c.createPhotoDraft);
router.get("/net-terms", protect, requireVerifiedShop, c.getNetTermsEligibility);
router.get("/admin/launch-readiness", protect, c.getLaunchReadiness);

module.exports = router;
