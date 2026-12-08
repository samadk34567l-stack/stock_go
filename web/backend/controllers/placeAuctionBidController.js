const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const User = require("../models/User");
const AuctionBid = require("../models/AuctionBid");
const { emitToRoom } = require("../config/socket");
const handleError = require("../utils/handleError");
const { applyAutoBids } = require("../utils/bigFeatures");

exports.placeFlashAuctionBid = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { bidAmountPKR } = req.body || {};
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const bidAmt = Number(bidAmountPKR);
    if (!Number.isFinite(bidAmt) || bidAmt <= 0) return res.status(400).json({ success: false, message: "Sahi bidAmountPKR darj karein!" });

    const listing = await Listing.findById(id);
    if (!listing || listing.status !== "Active") return res.status(404).json({ success: false, message: "Yeh lot active nahi hai!" });
    if (String(listing.seller) === String(req.user._id)) return res.status(400).json({ success: false, message: "Seller apni hi lot par boli nahi laga sakta!" });
    if (!listing.isFlashAuction) return res.status(400).json({ success: false, message: "Is lot par Wholesale B2B Auction active nahi hai!" });

    const now = new Date();
    if (listing.auctionEndsAt && now > new Date(listing.auctionEndsAt)) {
      return res.status(400).json({ success: false, message: "Wholesale Neelami (Auction) ka countdown khatam ho chuka hai!" });
    }
    if (bidAmt < listing.minFairBidFloor) {
      return res.status(400).json({ success: false, message: `Auction boli 80% Floor Price (PKR ${listing.minFairBidFloor}) se kam nahi ho sakti!` });
    }

    const minIncrement = listing.minBidIncrementPKR || 1000;
    const minimumRequiredBid = listing.highestBidder ? (listing.highestBidPKR || listing.minFairBidFloor) + minIncrement : listing.minFairBidFloor;
    if (bidAmt < minimumRequiredBid) {
      return res.status(400).json({ success: false, message: `Neelami Rule: Agli boli kam az kam PKR ${minimumRequiredBid} (Maujooda Bid + PKR ${minIncrement}) honi chahiye!` });
    }

    const previousBidderId = listing.highestBidder;
    listing.highestBidPKR = bidAmt;
    listing.highestBidder = req.user._id;
    const maskedTitle = `Verified ${req.user.shopCategory} Bidder • ${req.user.area}, ${req.user.city}`;
    listing.auctionBidHistory = listing.auctionBidHistory || [];
    listing.auctionBidHistory.push({ bidder: req.user._id, maskedBidderTitle: maskedTitle, bidAmountPKR: bidAmt, placedAt: now });

    let antiSnipingExtended = false;
    if (listing.auctionEndsAt) {
      const msLeft = new Date(listing.auctionEndsAt).getTime() - now.getTime();
      if (msLeft > 0 && msLeft <= 5 * 60 * 1000) {
        listing.auctionEndsAt = new Date(new Date(listing.auctionEndsAt).getTime() + 5 * 60 * 1000);
        antiSnipingExtended = true;
      }
    }
    await listing.save();

    await AuctionBid.create({
      listing: listing._id, seller: listing.seller, bidder: req.user._id,
      maskedBidderTitle: maskedTitle, bidAmountPKR: bidAmt, triggeredAntiSnipingExtension: antiSnipingExtended,
    });

    const autoBidPlaced = await applyAutoBids(listing._id, req.user._id);
    if (autoBidPlaced) {
      const refreshed = await Listing.findById(listing._id);
      if (refreshed) { listing.highestBidPKR = refreshed.highestBidPKR; listing.highestBidder = refreshed.highestBidder; listing.auctionBidHistory = refreshed.auctionBidHistory; }
    }

    const auctionState = {
      listingId: listing._id, currentHighestBidPKR: listing.highestBidPKR,
      nextMinimumRequiredBidPKR: listing.highestBidPKR + minIncrement,
      totalBidsPlaced: listing.auctionBidHistory.length,
      antiSnipingTimerExtended: antiSnipingExtended, auctionEndsAt: listing.auctionEndsAt,
      maskedBidderTitle: maskedTitle,
    };
    emitToRoom(`auction:${listing._id}`, "live_auction_bid", auctionState);

    if (previousBidderId && String(previousBidderId) !== String(req.user._id)) {
      const alertObj = {
        listingId: listing._id, title: listing.title, category: listing.category, newPrice: bidAmt,
        message: `⚡ Neelami Outbid Alert: '${listing.title}' mein kisi buyer ne PKR ${bidAmt} ki boli laga di hai!`, createdAt: now,
      };
      await User.findByIdAndUpdate(previousBidderId, { $push: { hotDropAlerts: { $each: [alertObj], $slice: -25 } } });
      emitToRoom(`user:${previousBidderId}`, "auction_outbid_alert", alertObj);
    }

    res.status(200).json({
      success: true,
      message: antiSnipingExtended
        ? `Mubarak ho! Aap ki boli (PKR ${bidAmt}) Highest Bid ban gayi hai! (Anti-Sniping Rule: Countdown 5 min barha diya gaya).`
        : `Mubarak ho! Aap ki boli (PKR ${bidAmt}) is waqt Highest Bid ban gayi hai!`,
      auctionState,
    });
  } catch (error) {
    handleError(res, error);
  }
};
