const express = require("express");
const router = express.Router();
const { postWantedStockRequest, getWantedStockBoard } = require("../controllers/wantedStockBoardController");
const { getFlashPoolDeals } = require("../controllers/flashPoolDealsController");
const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/flash-pool/deals", optionalAuth, getFlashPoolDeals);
router.get("/wanted/board", optionalAuth, getWantedStockBoard);
router.post("/wanted/create", protect, requireVerifiedShop, postWantedStockRequest);

module.exports = router;
