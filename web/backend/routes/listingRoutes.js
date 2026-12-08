const express = require("express");
const router = express.Router();

const { createListing } = require("../controllers/createListingController");
const { getMarketplaceFeed } = require("../controllers/marketplaceFeedController");
const { getSingleListing, getMyListings } = require("../controllers/singleListingAndInventoryController");

const brandFactoryOutletRoutes = require("./brandFactoryOutletRoutes");
const wholesaleAuctionRoutes = require("./wholesaleAuctionRoutes");
const wantedStockDemandRoutes = require("./wantedStockDemandRoutes");
const groupBuySyndicateRoutes = require("./groupBuySyndicateRoutes");
const aiPriceAndMatchRoutes = require("./aiPriceAndMatchRoutes");
const priceDropAndBoostRoutes = require("./priceDropAndBoostRoutes");
const smartBarterRoutes = require("./smartBarterRoutes");

const { protect, optionalAuth, requireVerifiedShop } = require("../middlewares/authMiddleware");
const { uploadMultipleImages } = require("../middlewares/uploadMiddleware");

router.get("/feed", optionalAuth, getMarketplaceFeed);
router.get("/my/inventory", protect, requireVerifiedShop, getMyListings);
router.post(
  "/create",
  protect,
  requireVerifiedShop,
  uploadMultipleImages("liveBatchImages", 5, "stockgo_batches"),
  createListing
);

router.use("/", brandFactoryOutletRoutes);
router.use("/", wholesaleAuctionRoutes);
router.use("/", wantedStockDemandRoutes);
router.use("/", groupBuySyndicateRoutes);
router.use("/", aiPriceAndMatchRoutes);
router.use("/", priceDropAndBoostRoutes);
router.use("/", smartBarterRoutes);

router.get("/:id", optionalAuth, getSingleListing);

module.exports = router;
