const Proposal = require("../models/Proposal");
const handleError = require("../utils/handleError");
const { maskPartyForProposal } = require("../utils/proposalHelpers");

exports.getIncomingProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find({ seller: req.user._id })
      .populate("targetListing", "title category askingClearancePrice totalCartons availableCartons urgencyBadge")
      .populate("barterOfferedListing", "title category askingClearancePrice totalCartons conditionGrade liveBatchImages")
      .populate("buyer", "ownerName shopName phone city area fullAddress shopCategory completedDealsCount")
      .sort({ createdAt: -1 })
      .lean();

    const formatted = proposals.map((p) => ({
      ...p,
      buyer: maskPartyForProposal(p.buyer, p.contactsUnlocked),
      buyerHandoverOTP: undefined,
    }));

    res.status(200).json({
      success: true,
      count: formatted.length,
      proposals: formatted,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getOutgoingProposals = async (req, res) => {
  try {
    const proposals = await Proposal.find({ buyer: req.user._id })
      .populate("targetListing", "title category askingClearancePrice totalCartons availableCartons urgencyBadge")
      .populate("barterOfferedListing", "title category askingClearancePrice totalCartons conditionGrade")
      .populate("seller", "ownerName shopName phone city area fullAddress shopCategory completedDealsCount")
      .sort({ createdAt: -1 })
      .lean();

    const formatted = proposals.map((p) => ({
      ...p,
      seller: maskPartyForProposal(p.seller, p.contactsUnlocked),
      sellerBarterOTP: undefined,
    }));

    res.status(200).json({
      success: true,
      count: formatted.length,
      proposals: formatted,
    });
  } catch (error) {
    handleError(res, error);
  }
};

