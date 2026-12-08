const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { attachBonusCartonScheme, getActiveMandiSchemesFeed } = require("../controllers/bonusCartonSchemeController");

router.get("/feed", getActiveMandiSchemesFeed);
router.post("/attach", protect, attachBonusCartonScheme);
router.post("/attach/:listingId", protect, attachBonusCartonScheme);

module.exports = router;

