const express = require("express");
const router = express.Router();
const c = require("../controllers/proFeaturesController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/overview", protect, requireVerifiedShop, c.getProOverview);
router.post("/inspections/:listingId", protect, requireVerifiedShop, c.createInspection);
router.get("/inspections/:listingId", protect, requireVerifiedShop, c.getInspections);
router.post("/bulk-import", protect, requireVerifiedShop, c.bulkImportListings);
router.post("/barcode/scan", protect, requireVerifiedShop, c.scanBarcodeStock);
router.get("/barcode/events", protect, requireVerifiedShop, c.getBarcodeEvents);
router.get("/crm", protect, requireVerifiedShop, c.getSellerCrm);
router.post("/crm/contacts", protect, requireVerifiedShop, c.createCrmContact);
router.post("/crm/followups/:contactId/complete", protect, requireVerifiedShop, c.completeCrmFollowUp);
router.post("/promoted-lots/:listingId", protect, requireVerifiedShop, c.promoteLot);
router.get("/promoted-lots", protect, requireVerifiedShop, c.getPromotedLots);
router.get("/branches", protect, requireVerifiedShop, c.getBranches);
router.post("/branches", protect, requireVerifiedShop, c.createBranch);
router.get("/staff", protect, requireVerifiedShop, c.getStaff);
router.post("/staff", protect, requireVerifiedShop, c.createStaff);
router.post("/challans/:proposalId", protect, requireVerifiedShop, c.createChallan);
router.get("/challans", protect, requireVerifiedShop, c.getChallans);
router.get("/demand-forecast", protect, requireVerifiedShop, c.getDemandForecast);

module.exports = router;
