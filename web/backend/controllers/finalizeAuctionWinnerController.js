const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const User = require("../models/User");
const Proposal = require("../models/Proposal");
const AuctionBid = require("../models/AuctionBid");
const Notification = require("../models/Notification");
const handleError = require("../utils/handleError");

exports.finalizeWholesaleAuction = async (req, res) => {
  try {
    const { id } = req.params || {};
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findById(id);
    if (!listing || !listing.isFlashAuction) {
      return res.status(404).json({ success: false, message: "Yeh Wholesale Auction lot nahi mili!" });
    }

    const isSeller = String(listing.seller) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    if (!isSeller && !isAdmin) {
      return res.status(403).json({ success: false, message: "Sirf Lot ka Seller ya Admin hi Auction finalize kar sakta hai!" });
    }

    if (!listing.highestBidder) {
      listing.isFlashAuction = false;
      listing.auctionEndsAt = null;
      await listing.save();
      return res.status(200).json({
        success: true,
        message: "Neelami khatam kar di gayi (Koi boli nahi aayi, lot normal mode mein Active hai).",
      });
    }

    const winningProposal = await Proposal.create({
      targetListing: listing._id, seller: listing.seller, buyer: listing.highestBidder,
      proposalType: "Cash_Bid", requestedCartons: listing.availableCartons,
      offeredCashAmount: listing.highestBidPKR, status: "Accepted_Awaiting_Fee",
    });

    listing.isFlashAuction = false;
    listing.status = "Locked_In_Deal";
    await listing.save();

    const winMsg = `🏆 Mubarak Ho! Aap ne '${listing.title}' ki Wholesale B2B Neelami PKR ${listing.highestBidPKR} ki Highest Bid se jeet li hai! Ab 48h visit gate-pass lein; buyer seller ke paas ja kar maal dekh kar cash payment kare ga.`;

    await Promise.all([
      AuctionBid.findOneAndUpdate(
        { listing: listing._id, bidder: listing.highestBidder, bidAmountPKR: listing.highestBidPKR },
        { isWinningBid: true }
      ),
      Notification.create({
        recipient: listing.highestBidder, relatedListing: listing._id, relatedProposal: winningProposal._id,
        alertType: "Auction_Winner_Alert", title: listing.title, category: listing.category,
        message: winMsg, newPricePKR: listing.highestBidPKR,
      }),
      User.findByIdAndUpdate(listing.highestBidder, {
        $push: {
          hotDropAlerts: {
            $each: [{ listingId: listing._id, title: listing.title, category: listing.category, newPrice: listing.highestBidPKR, message: winMsg, createdAt: new Date() }],
            $slice: -25,
          },
        },
      }),
    ]);

    res.status(200).json({
      success: true,
      message: `Wholesale B2B Neelami mukammal! Highest Bidder (PKR ${listing.highestBidPKR}) ke liye Accepted Deal generate ho gayi hai.`,
      winningProposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};
