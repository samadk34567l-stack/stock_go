const express = require("express");
const router = express.Router();
const { configureAutoBuySniperBot, getMySniperBotStatus } = require("../controllers/autoBuySniperBotController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.post("/configure", protect, requireVerifiedShop, configureAutoBuySniperBot);
router.get("/my-rules", protect, requireVerifiedShop, getMySniperBotStatus);

module.exports = router;

