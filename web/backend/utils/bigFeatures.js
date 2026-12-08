const AuctionBid = require("../models/AuctionBid");
const AutoBid = require("../models/AutoBid");
const Listing = require("../models/Listing");
const ShopFollow = require("../models/ShopFollow");
const { createNotification } = require("./engagement");

const CITY_DISTANCE_KM = {
  "karachi|hyderabad": 165,
  "karachi|lahore": 1210,
  "karachi|islamabad": 1400,
  "karachi|multan": 900,
  "karachi|sukkur": 480,
  "lahore|islamabad": 375,
  "lahore|rawalpindi": 360,
  "lahore|faisalabad": 130,
  "lahore|multan": 340,
  "lahore|gujranwala": 80,
  "lahore|sialkot": 130,
  "islamabad|peshawar": 180,
  "islamabad|rawalpindi": 20,
  "multan|bahawalpur": 100,
  "faisalabad|multan": 240,
  "peshawar|lahore": 520,
};

const normalizeCity = (city) => String(city || "").trim().toLowerCase();

const estimateDistanceKm = (fromCity, toCity) => {
  const from = normalizeCity(fromCity);
  const to = normalizeCity(toCity);
  if (!from || !to || from === to) return 15;
  return CITY_DISTANCE_KM[`${from}|${to}`] || CITY_DISTANCE_KM[`${to}|${from}`] || 350;
};

const estimateFreight = ({ fromCity, toCity, cartons = 1, weightKg = 0, vehicleType = "Suzuki" }) => {
  const distanceKm = estimateDistanceKm(fromCity, toCity);
  const vehicleRate = /truck|mazda/i.test(vehicleType) ? 95 : /pickup|shehzore/i.test(vehicleType) ? 70 : 55;
  const cartonRate = Math.max(1, Number(cartons || 1)) * 35;
  const weightRate = Math.max(0, Number(weightKg || 0)) * 8;
  const estimatedCostPKR = Math.round(1200 + distanceKm * vehicleRate + cartonRate + weightRate);
  const loaderCostPKR = Math.round(600 + Math.max(1, Number(cartons || 1)) * 45);
  return { distanceKm, estimatedCostPKR, loaderCostPKR, totalCostPKR: estimatedCostPKR + loaderCostPKR };
};

const parseManifestItems = (value) => {
  if (!value) return [];
  let items = value;
  if (typeof value === "string") {
    try {
      items = JSON.parse(value);
    } catch {
      items = value.split("\n").map((line) => {
        const [itemName, quantity, condition, retailValuePKR, notes] = line.split(",").map((part) => part.trim());
        return { itemName, quantity, condition, retailValuePKR, notes };
      });
    }
  }
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => ({
      itemName: String(item.itemName || item.name || "").trim(),
      quantity: Math.max(1, Number(item.quantity || 1)),
      condition: String(item.condition || "Grade_A_Sealed").trim(),
      retailValuePKR: Math.max(0, Number(item.retailValuePKR || item.retailValue || 0)),
      notes: String(item.notes || "").trim(),
    }))
    .filter((item) => item.itemName);
};

const manifestSummary = (listing) => {
  const items = listing.manifestItems || [];
  return {
    palletType: listing.palletType || "",
    totalItems: items.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    totalRetailValuePKR: items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.retailValuePKR || 0), 0),
    manifestItems: items,
  };
};

const applyAutoBids = async (listingId, excludeBidderId = null) => {
  const listing = await Listing.findById(listingId);
  if (!listing || !listing.isFlashAuction || listing.status !== "Active") return null;
  if (listing.auctionEndsAt && new Date() > new Date(listing.auctionEndsAt)) return null;

  const rules = await AutoBid.find({ listing: listing._id, isActive: true }).sort({ maxBidPKR: -1, createdAt: 1 });
  let placed = null;
  for (const rule of rules) {
    if (excludeBidderId && String(rule.bidder) === String(excludeBidderId)) continue;
    if (String(rule.bidder) === String(listing.seller)) continue;
    if (String(rule.bidder) === String(listing.highestBidder)) continue;
    const increment = Math.max(Number(rule.incrementPKR || 1000), Number(listing.minBidIncrementPKR || 1000));
    const nextBid = listing.highestBidder ? Number(listing.highestBidPKR || listing.minFairBidFloor) + increment : Number(listing.minFairBidFloor);
    if (nextBid > Number(rule.maxBidPKR)) continue;

    listing.highestBidPKR = nextBid;
    listing.highestBidder = rule.bidder;
    listing.auctionBidHistory = listing.auctionBidHistory || [];
    listing.auctionBidHistory.push({ bidder: rule.bidder, maskedBidderTitle: "Auto-Bid Buyer", bidAmountPKR: nextBid, placedAt: new Date() });
    await listing.save();
    await AuctionBid.create({ listing: listing._id, seller: listing.seller, bidder: rule.bidder, maskedBidderTitle: "Auto-Bid Buyer", bidAmountPKR: nextBid });
    rule.lastAutoBidPKR = nextBid;
    rule.triggeredCount = Number(rule.triggeredCount || 0) + 1;
    await rule.save();
    await createNotification({ recipient: listing.seller, alertType: "Bid_Received", title: "Auto-bid lagi", message: `${listing.title} par auto-bid PKR ${nextBid} lagi.`, category: listing.category, relatedListing: listing._id });
    placed = { bidder: rule.bidder, bidAmountPKR: nextBid };
    break;
  }
  return placed;
};

const notifyFollowersOfNewListing = async (listing, seller) => {
  try {
    const follows = await ShopFollow.find({ shop: seller._id }).limit(200);
    await Promise.all(
      follows.map((follow) =>
        createNotification({
          recipient: follow.follower,
          alertType: "New_Lot",
          title: "Followed shop ne new lot lagaya",
          message: `${seller.shopName} ne ${listing.title} lagaya. Price PKR ${listing.askingClearancePrice}.`,
          category: listing.category,
          relatedListing: listing._id,
          newPricePKR: listing.askingClearancePrice,
        })
      )
    );
    return follows.length;
  } catch {
    return 0;
  }
};

module.exports = { applyAutoBids, estimateFreight, manifestSummary, notifyFollowersOfNewListing, parseManifestItems };
