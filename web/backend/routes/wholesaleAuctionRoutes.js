const express = require("express");
const router = express.Router();
const { startFlashAuction24h } = require("../controllers/startAuctionController");
const { placeFlashAuctionBid } = require("../controllers/placeAuctionBidController");
const { getLiveWholesaleAuctions } = require("../controllers/liveAuctionsFeedController");
const { finalizeWholesaleAuction } = require("../controllers/finalizeAuctionWinnerController");
const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/auctions/live", optionalAuth, getLiveWholesaleAuctions);
router.post("/:id/auction/start", protect, requireVerifiedShop, startFlashAuction24h);
router.post("/:id/auction/bid", protect, requireVerifiedShop, placeFlashAuctionBid);
router.post("/:id/auction/finalize", protect, requireVerifiedShop, finalizeWholesaleAuction);

module.exports = router;
