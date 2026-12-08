const express = require("express");
const router = express.Router();
const { getAiDealAgentStatus, getDailyPlan, getLotAdvice, createNegotiationDraft, askAiDealAgent } = require("../controllers/aiDealAgentController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/status", protect, getAiDealAgentStatus);
router.get("/daily-plan", protect, requireVerifiedShop, getDailyPlan);
router.post("/lot-advice/:listingId", protect, requireVerifiedShop, getLotAdvice);
router.post("/negotiation-draft", protect, requireVerifiedShop, createNegotiationDraft);
router.post("/ask", protect, requireVerifiedShop, askAiDealAgent);

module.exports = router;
