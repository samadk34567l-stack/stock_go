const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { registerOuterBoxDampFlashDeal, getOuterBoxDampFlashFeed } = require("../controllers/outerBoxDampDealController");

router.get("/feed", getOuterBoxDampFlashFeed);
router.post("/register", protect, registerOuterBoxDampFlashDeal);
router.post("/register/:listingId", protect, registerOuterBoxDampFlashDeal);

module.exports = router;
