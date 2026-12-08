const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
  createFreightQuote,
  createLiveSellingSession,
  createLotReel,
  createRfqQuote,
  followShop,
  getAuctionCalendar,
  getFollowing,
  getLiveSellingSessions,
  getLotReels,
  getManifest,
  getMyAutoBids,
  getRfqQuotes,
  getSavedLots,
  getShareLot,
  getStorefront,
  getStorefronts,
  likeLotReel,
  saveLot,
  setAutoBid,
  unfollowShop,
  unsaveLot,
  updateLiveSellingSession,
  updateManifest,
  updateRfqQuoteStatus,
} = require("../controllers/bigFeaturesController");

router.use(protect);
router.get("/manifest/:listingId", getManifest);
router.put("/manifest/:listingId", updateManifest);
router.post("/auto-bid", setAutoBid);
router.get("/auto-bid/my", getMyAutoBids);
router.post("/freight-quote", createFreightQuote);
router.get("/storefronts", getStorefronts);
router.get("/storefronts/:userId", getStorefront);
router.post("/follow/:userId", followShop);
router.delete("/follow/:userId", unfollowShop);
router.get("/following", getFollowing);

router.get("/auction-calendar", getAuctionCalendar);
router.post("/rfq/:demandId/quotes", createRfqQuote);
router.get("/rfq/:demandId/quotes", getRfqQuotes);
router.patch("/rfq/quotes/:quoteId", updateRfqQuoteStatus);
router.post("/reels", createLotReel);
router.get("/reels", getLotReels);
router.post("/reels/:reelId/like", likeLotReel);
router.post("/live-selling", createLiveSellingSession);
router.get("/live-selling", getLiveSellingSessions);
router.post("/live-selling/:sessionId/:action", updateLiveSellingSession);
router.post("/saved-lots/:listingId", saveLot);
router.delete("/saved-lots/:listingId", unsaveLot);
router.get("/saved-lots", getSavedLots);
router.get("/share/:listingId", getShareLot);

module.exports = router;
