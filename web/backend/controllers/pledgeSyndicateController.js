const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const SyndicatePledge = require("../models/SyndicatePledge");
const handleError = require("../utils/handleError");

exports.pledgeSplitLotSyndicate = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { pledgedCartons } = req.body || {};
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const cartons = Number(pledgedCartons);
    if (!Number.isFinite(cartons) || cartons < 1) {
      return res.status(400).json({ success: false, message: "Syndicate Pool mein shamil hone ke liye kam az kam 1 carton pledge karna zaroori hai!" });
    }

    const listing = await Listing.findById(id);
    if (!listing || listing.status !== "Active") return res.status(404).json({ success: false, message: "Yeh lot active nahi hai ya mil nahi saki!" });
    if (String(listing.seller) === String(req.user._id)) return res.status(400).json({ success: false, message: "Aap apni hi lot ke Syndicate Pool mein hissa nahi le sakte!" });
    if (listing.category === "Medical" && !req.user.hasDrugLicense && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Pharma Lock: Medicine lot ke Syndicate Pool mein hissa lene ke liye Drug License zaroori hai!" });
    }

    listing.syndicatePledges = listing.syndicatePledges || [];
    const existingIndex = listing.syndicatePledges.findIndex((p) => String(p.buyer) === String(req.user._id));
    if (existingIndex !== -1) listing.syndicatePledges.splice(existingIndex, 1);

    const alreadyPledged = listing.syndicatePledges.reduce((sum, p) => sum + p.pledgedCartons, 0);
    const remainingPoolCartons = listing.availableCartons - alreadyPledged;
    if (cartons > remainingPoolCartons) {
      return res.status(400).json({ success: false, message: `Syndicate Pool mein sirf ${remainingPoolCartons} cartons baqi hain!` });
    }

    const proportionalCashPKR = Math.round((listing.askingClearancePrice / listing.totalCartons) * cartons);
    listing.syndicatePledges.push({ buyer: req.user._id, pledgedCartons: cartons, proportionalCashPKR, createdAt: new Date() });

    await SyndicatePledge.findOneAndUpdate(
      { listing: listing._id, buyer: req.user._id, status: "Active_In_Pool" },
      { listing: listing._id, seller: listing.seller, buyer: req.user._id, pledgedCartons: cartons, proportionalCashPKR, status: "Active_In_Pool" },
      { upsert: true, returnDocument: "after" }
    );

    const newTotalPledged = alreadyPledged + cartons;
    const poolFillPercentage = Math.round((newTotalPledged / listing.availableCartons) * 100);
    let autoCreatedProposalsCount = 0;

    if (newTotalPledged === listing.availableCartons) {
      for (const pledge of listing.syndicatePledges) {
        await Proposal.create({
          targetListing: listing._id, seller: listing.seller, buyer: pledge.buyer,
          proposalType: "Cash_Bid", requestedCartons: pledge.pledgedCartons,
          offeredCashAmount: pledge.proportionalCashPKR, status: "Accepted_Awaiting_Fee",
        });
        autoCreatedProposalsCount += 1;
      }
      await SyndicatePledge.updateMany({ listing: listing._id, status: "Active_In_Pool" }, { status: "Converted_To_Accepted_Deal" });
      listing.syndicatePledges = [];
      listing.status = "Locked_In_Deal";
    }
    await listing.save();

    res.status(200).json({
      success: true,
      message: autoCreatedProposalsCount > 0
        ? `Mubarak ho! Split-Lot Syndicate Pool 100% bhar gaya! Tamam ${autoCreatedProposalsCount} buyers ke liye Accepted Deals generate ho gayi hain.`
        : `Aap ke ${cartons} cartons (PKR ${proportionalCashPKR}) Syndicate Pool mein darj ho gaye! Pool ab ${poolFillPercentage}% bhar chuka hai.`,
      syndicateSummary: {
        lotTotalAvailableCartons: listing.availableCartons, totalPledgedCartons: newTotalPledged,
        remainingCartonsToFillPool: listing.availableCartons - newTotalPledged, poolFillPercentage,
        syndicateTriggeredDealsCount: autoCreatedProposalsCount,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
