const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const { calculateDaysUntilExpiry, calculateFairBidFloor } = require("./listingHelpers");

let maintenanceRunning = false;

exports.runBackgroundMaintenance = async () => {
  if (maintenanceRunning) return;
  maintenanceRunning = true;
  try {
    const now = new Date();
    const cutoffDate = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

    await Listing.updateMany(
      { status: "Active", stockType: "Near_Expiry", expiryDate: { $lt: cutoffDate } },
      { $set: { status: "Expired_Hidden" } }
    );

    const endedAuctions = await Listing.find({ status: "Active", isFlashAuction: true, auctionEndsAt: { $lte: now } });
    for (const auctionLot of endedAuctions) {
      if (auctionLot.highestBidder && auctionLot.availableCartons > 0) {
        await Proposal.create({
          targetListing: auctionLot._id, seller: auctionLot.seller, buyer: auctionLot.highestBidder,
          proposalType: "Cash_Bid", requestedCartons: auctionLot.availableCartons,
          offeredCashAmount: auctionLot.highestBidPKR, status: "Accepted_Awaiting_Fee",
        });
        auctionLot.isFlashAuction = false;
        auctionLot.status = "Locked_In_Deal";
        await auctionLot.save();

        const msg = `🏆 Neelami Jeet Gaye! '${auctionLot.title}' ka countdown khatam ho gaya aur aap ki Highest Bid (PKR ${auctionLot.highestBidPKR}) accept ho gayi!`;
        await User.findByIdAndUpdate(auctionLot.highestBidder, {
          $push: {
            hotDropAlerts: {
              $each: [{ listingId: auctionLot._id, title: auctionLot.title, category: auctionLot.category, newPrice: auctionLot.highestBidPKR, message: msg, createdAt: now }],
              $slice: -25,
            },
          },
        });
      } else {
        auctionLot.isFlashAuction = false;
        auctionLot.auctionEndsAt = null;
        await auctionLot.save();
      }
    }

    const expiredProposals = await Proposal.find({ status: "GatePass_Active_48h", gatePassExpiresAt: { $lt: now } });
    for (const prop of expiredProposals) {
      prop.status = "Cancelled_Expired";
      prop.rejectionReason = "48-Hour Gate-Pass pickup window expired";
      await prop.save();
      await Listing.updateOne({ _id: prop.targetListing, status: "Locked_In_Deal", availableCartons: { $gt: 0 } }, { status: "Active" });
    }

    const activeListings = await Listing.find({ status: "Active" });
    for (const lot of activeListings) {
      const daysSinceListed = Math.floor((now - new Date(lot.createdAt)) / (1000 * 60 * 60 * 24));
      const daysUntilExp = calculateDaysUntilExpiry(lot.expiryDate);
      let newStage = lot.clearanceStage;

      if (daysUntilExp !== null && !isNaN(daysUntilExp) && daysUntilExp <= 20 && daysUntilExp >= 15) {
        newStage = "Stage_3_FlashPool";
      } else if (daysSinceListed >= 10 && lot.clearanceStage === "Stage_1_PriceDrop") {
        newStage = "Stage_2_BarterPriority";
        lot.acceptsBarter = true;
      } else if (daysSinceListed >= 7 && lot.clearanceStage === "Stage_0_Normal") {
        newStage = "Stage_1_PriceDrop";
      }

      if (newStage !== lot.clearanceStage) {
        lot.clearanceStage = newStage;
        if (lot.autoPriceDecayEnabled) {
          const floorLimit = lot.autoDecayFloorPrice || lot.minFairBidFloor;
          const decayedPrice = Math.max(floorLimit, Math.round(lot.askingClearancePrice * 0.92));
          lot.askingClearancePrice = decayedPrice;
          lot.minFairBidFloor = calculateFairBidFloor(decayedPrice);
        }
        await lot.save();
      }
    }
  } catch (error) {
    console.error("Background Maintenance Error:", error.message);
  } finally {
    maintenanceRunning = false;
  }
};

exports.startAutomatedScheduler = () => {
  try {
    const ONE_HOUR_MS = 60 * 60 * 1000;
    const initTimer = setTimeout(() => exports.runBackgroundMaintenance(), 5000);
    const timer = setInterval(() => exports.runBackgroundMaintenance(), ONE_HOUR_MS);
    if (initTimer.unref) initTimer.unref();
    if (timer.unref) timer.unref();
  } catch (error) {
    console.error("Scheduler Init Error:", error.message);
  }
};
