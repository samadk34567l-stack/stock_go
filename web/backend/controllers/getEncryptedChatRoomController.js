const Proposal = require("../models/Proposal");
const ChatMessage = require("../models/ChatMessage");
const handleError = require("../utils/handleError");
const { maskPartyForProposal } = require("../utils/proposalHelpers");

exports.getProposalChatRoom = async (req, res) => {
  try {
    const { id } = req.params || {};
    const [proposal, chatDocs] = await Promise.all([
      Proposal.findById(id)
        .populate("targetListing", "title category askingClearancePrice")
        .populate("buyer", "ownerName shopName phone city area shopCategory ratingAverage")
        .populate("seller", "ownerName shopName phone city area shopCategory ratingAverage")
        .lean(),
      ChatMessage.find({ proposal: id }).sort({ createdAt: 1 }).lean(),
    ]);

    if (!proposal) {
      return res.status(404).json({ success: false, message: "Proposal / Chat Room nahi mila!" });
    }

    const isBuyer = String(proposal.buyer?._id) === String(req.user._id);
    const isSeller = String(proposal.seller?._id) === String(req.user._id);
    const isAdmin = req.user.role === "admin";

    if (!isBuyer && !isSeller && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Yeh Encrypted Chat Room sirf Buyer aur Seller ke liye hai!",
      });
    }

    const messagesList = chatDocs.length > 0 ? chatDocs : proposal.chatMessages || [];

    res.status(200).json({
      success: true,
      chatRoom: {
        proposalId: proposal._id,
        proposalStatus: proposal.status,
        contactsUnlocked: proposal.contactsUnlocked,
        antiBypassStatus: proposal.contactsUnlocked
          ? "Unlocked (Direct Phone & Location Visible)"
          : "Active Firewall (Phone Numbers & Direct Contacts Masked Until Deal Accept / Visit Gate-Pass)",
        targetListing: proposal.targetListing,
        buyerParty: maskPartyForProposal(proposal.buyer, proposal.contactsUnlocked),
        sellerParty: maskPartyForProposal(proposal.seller, proposal.contactsUnlocked),
        messagesCount: messagesList.length,
        messages: messagesList,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};
