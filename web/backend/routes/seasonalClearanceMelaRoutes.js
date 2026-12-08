const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { enrollLotInSeasonalMela, getSeasonalMelaFeed } = require("../controllers/seasonalClearanceMelaController");

router.get("/feed", getSeasonalMelaFeed);
router.post("/enroll", protect, enrollLotInSeasonalMela);
router.post("/enroll/:listingId", protect, enrollLotInSeasonalMela);

module.exports = router;
