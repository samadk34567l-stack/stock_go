const express = require("express");
const router = express.Router();
const { getBarterMatches } = require("../controllers/directBarterMatchController");
const { findTriangularBarterRings } = require("../controllers/triangularBarterRingController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/:id/barter-matches", protect, requireVerifiedShop, getBarterMatches);
router.get("/:id/triangular-barter", protect, requireVerifiedShop, findTriangularBarterRings);

module.exports = router;
