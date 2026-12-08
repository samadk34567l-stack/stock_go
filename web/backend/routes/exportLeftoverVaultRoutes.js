const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { tagExportLeftoverFactoryLot, getExportLeftoverLotsFeed } = require("../controllers/exportLeftoverVaultController");

router.get("/feed", getExportLeftoverLotsFeed);
router.post("/tag", protect, tagExportLeftoverFactoryLot);
router.post("/tag/:listingId", protect, tagExportLeftoverFactoryLot);

module.exports = router;
