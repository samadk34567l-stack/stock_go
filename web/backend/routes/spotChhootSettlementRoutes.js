const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { requestSpotDamageChhoot, approveSpotDamageChhoot } = require("../controllers/spotChhootSettlementController");

router.post("/request", protect, requestSpotDamageChhoot);
router.post("/request/:proposalId", protect, requestSpotDamageChhoot);
router.post("/approve", protect, approveSpotDamageChhoot);
router.post("/approve/:proposalId", protect, approveSpotDamageChhoot);

module.exports = router;

