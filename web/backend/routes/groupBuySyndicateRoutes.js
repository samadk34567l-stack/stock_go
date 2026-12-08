const express = require("express");
const router = express.Router();
const { pledgeSplitLotSyndicate } = require("../controllers/pledgeSyndicateController");
const { getSyndicatePoolStatus } = require("../controllers/syndicateStatusController");
const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.post("/:id/syndicate-pledge", protect, requireVerifiedShop, pledgeSplitLotSyndicate);
router.get("/:id/syndicate-status", optionalAuth, getSyndicatePoolStatus);

module.exports = router;
