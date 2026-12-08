const Proposal = require("../models/Proposal");
const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { calculateProportionalPricing } = require("../utils/proposalHelpers");
const { evaluateStockUrgency } = require("../utils/listingHelpers");
const { createNotification } = require("../utils/engagement");

exports.respondToProposal = async (req, res) => {
  try {
    const { action, rejectionReason, counterCashAmount } = req.body || {};

    if (!["Accept", "Reject", "Counter"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "action sirf 'Accept', 'Reject', ya 'Counter' ho sakta hai!",
      });
    }

    const proposal = await Proposal.findById(req.params.id);
    if (!proposal) {
      return res.status(404).json({ success: false, message: "Proposal nahi mila!" });
    }

    if (String(proposal.seller) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Sirf is maal ka Seller hi is proposal par jawab de sakta hai!",
      });
    }

    if (proposal.status !== "Pending_Seller_Review") {
      return res.status(400).json({
        success: false,
        message: `Yeh proposal pehle hi '${proposal.status}' state mein hai!`,
      });
    }

    if (action === "Reject") {
      proposal.status = "Cancelled_Expired";
      proposal.rejectionReason = rejectionReason || "Seller declined the offer";
      await proposal.save();
      await createNotification({ recipient: proposal.buyer, alertType: "Deal_Update", title: "Deal update", message: `Seller ne aap ki deal par response diya. Status: ${proposal.status}.`, relatedProposal: proposal._id, relatedListing: proposal.targetListing });
      return res.status(200).json({
        success: true,
        message: "Proposal reject kar diya gaya hai.",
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

    if (action === "Accept" && proposal.proposalType === "Barter_Swap") {
      const offeredListing = proposal.barterOfferedListing
        ? await Listing.findById(proposal.barterOfferedListing)
        : null;
      if (
        !offeredListing ||
        offeredListing.status !== "Active" ||
        offeredListing.availableCartons <= 0 ||
        String(offeredListing.seller) !== String(proposal.buyer)
      ) {
        return res.status(400).json({
          success: false,
          message: "Barter mein offer ki gayi lot ab Active nahi hai, yeh deal accept nahi ho sakti!",
        });
      }
      const offeredUrgency = evaluateStockUrgency(offeredListing.stockType, offeredListing.expiryDate);
      if (!offeredUrgency.isAllowed) {
        return res.status(400).json({ success: false, message: offeredUrgency.reason });
      }
    }

    if (action === "Counter") {
      const counterAmt = Number(counterCashAmount);
      const pricing = calculateProportionalPricing(listing, proposal.requestedCartons);

      if (!counterAmt || counterAmt < pricing.proportionalFloorPrice || counterAmt > pricing.proportionalAskingPrice) {
        return res.status(400).json({
          success: false,
          message: `inDrive Counter-Offer Rule: Counter price PKR ${pricing.proportionalFloorPrice} aur PKR ${pricing.proportionalAskingPrice} ke darmiyan honi chahiye!`,
        });
      }

      proposal.sellerCounterCashAmount = counterAmt;
      proposal.status = "Countered_By_Seller";
      await proposal.save();

      return res.status(200).json({
        success: true,
        message: `Seller Counter-Offer (PKR ${counterAmt}) Buyer ko bhej di gayi hai!`,
        proposal,
      });
    }

    proposal.status = "Accepted_Awaiting_Fee";
    await proposal.save();
    await createNotification({ recipient: proposal.buyer, alertType: "Deal_Update", title: "Deal accept ho gayi", message: "Seller ne deal accept kar li hai. Wallet se unlock karke gate-pass kholen.", relatedProposal: proposal._id, relatedListing: proposal.targetListing });

    if (proposal.requestedCartons === listing.availableCartons) {
      listing.status = "Locked_In_Deal";
      await listing.save();
    }

    res.status(200).json({
      success: true,
      message: "Deal Accept ho gayi! Ab contacts aur 48h visit gate-pass khul jayega. Buyer seller ke paas ja kar maal dekh kar cash dega; wallet se sirf 1% seller aur 1% buyer commission handover par katega.",
      nextStep: "Proceed to Visit Gate-Pass",
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

