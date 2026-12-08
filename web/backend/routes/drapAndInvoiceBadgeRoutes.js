const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { submitDrapOrPurchaseInvoiceBadge, getListingComplianceBadge } = require("../controllers/drapAndInvoiceBadgeController");

router.post("/submit", protect, submitDrapOrPurchaseInvoiceBadge);
router.post("/submit/:listingId", protect, submitDrapOrPurchaseInvoiceBadge);
router.get("/:listingId", getListingComplianceBadge);

module.exports = router;
