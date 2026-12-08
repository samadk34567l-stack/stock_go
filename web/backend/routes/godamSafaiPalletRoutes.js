const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { createGodamSafaiMixedPallet, getGodamSafaiPalletsFeed } = require("../controllers/godamSafaiPalletController");

router.get("/feed", getGodamSafaiPalletsFeed);
router.post("/create", protect, createGodamSafaiMixedPallet);
router.post("/create/:listingId", protect, createGodamSafaiMixedPallet);

module.exports = router;
