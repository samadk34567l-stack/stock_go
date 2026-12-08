const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { evaluateStockUrgency } = require("../utils/listingHelpers");

exports.respondToCounterOffer = async (req, res) => {
  try {
    const { action } = req.body || {};

    if (!["Accept", "Reject"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "action sirf 'Accept' ya 'Reject' ho sakta hai!",
      });
    }

    const proposal = await Proposal.findById(req.params.id);
    if (!proposal || proposal.status !== "Countered_By_Seller") {
      return res.status(404).json({
        success: false,
        message: "Countered proposal nahi mila!",
      });
    }

    if (String(proposal.buyer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Sirf Buyer hi Seller ki Counter-Offer accept ya reject kar sakta hai!",
      });
    }

    if (action === "Reject") {
      proposal.status = "Cancelled_Expired";
      proposal.rejectionReason = "Buyer declined Seller counter-offer";
      await proposal.save();

      return res.status(200).json({
        success: true,
        message: "Aap ne Seller ki Counter-Offer reject kar di hai.",
        proposal,
      });
    }

    const listing = await Listing.findById(proposal.targetListing);
    if (!listing || listing.status !== "Active" || listing.availableCartons < proposal.requestedCartons) {
      return res.status(400).json({
        success: false,
        message: "Lot mein ab itne cartons mojood nahi hain!",
      });
    }
    const urgencyCheck = evaluateStockUrgency(listing.stockType, listing.expiryDate);
    if (!urgencyCheck.isAllowed) {
      return res.status(400).json({ success: false, message: urgencyCheck.reason });
    }

    proposal.offeredCashAmount = proposal.sellerCounterCashAmount;
    proposal.status = "Accepted_Awaiting_Fee";
    await proposal.save();

    if (proposal.requestedCartons === listing.availableCartons) {
      listing.status = "Locked_In_Deal";
      await listing.save();
    }

    res.status(200).json({
      success: true,
      message: `Counter-Offer (PKR ${proposal.offeredCashAmount}) Accept ho gayi! Ab visit gate-pass lein; buyer seller ke paas ja kar maal dekh kar cash dega.`,
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.withdrawProposal = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) {
      return res.status(404).json({ success: false, message: "Proposal nahi mila!" });
    }

    if (String(proposal.buyer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Sirf Buyer apni offer wapas le sakta hai!" });
    }

    if (proposal.status !== "Pending_Seller_Review") {
      return res.status(400).json({
        success: false,
        message: "Seller ke accept karne ke baad offer withdraw nahi ho sakti!",
      });
    }

    proposal.status = "Cancelled_Expired";
    proposal.rejectionReason = "Withdrawn by Buyer";
    await proposal.save();

    res.status(200).json({
      success: true,
      message: "Aap ki offer wapas (withdraw) le li gayi hai.",
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

