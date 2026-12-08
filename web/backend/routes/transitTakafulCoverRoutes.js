const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { activateTransitTakafulCover, getProposalTakafulStatus } = require("../controllers/transitTakafulCoverController");

router.post("/activate", protect, activateTransitTakafulCover);
router.post("/activate/:proposalId", protect, activateTransitTakafulCover);
router.get("/status/:proposalId", protect, getProposalTakafulStatus);

module.exports = router;
