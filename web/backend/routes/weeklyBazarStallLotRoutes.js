const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { enrollWeeklyBazarMicroLot, getWeeklyBazarStallFeed } = require("../controllers/weeklyBazarStallLotController");

router.get("/feed", getWeeklyBazarStallFeed);
router.post("/enroll", protect, enrollWeeklyBazarMicroLot);
router.post("/enroll/:listingId", protect, enrollWeeklyBazarMicroLot);

module.exports = router;
