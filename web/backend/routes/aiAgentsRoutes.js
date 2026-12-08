const express = require("express");
const router = express.Router();
const c = require("../controllers/aiAgentsController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/suite", protect, requireVerifiedShop, c.getAgentSuite);
router.post("/run/:agentId", protect, requireVerifiedShop, c.runAgent);

module.exports = router;
