const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { certifyColdChainLot, getColdChainVerifiedLots } = require("../controllers/coldChainStockVaultController");

router.get("/feed", getColdChainVerifiedLots);
router.post("/certify", protect, certifyColdChainLot);
router.post("/certify/:listingId", protect, certifyColdChainLot);

module.exports = router;
