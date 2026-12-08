const express = require("express");
const router = express.Router();
const { submitCashBid } = require("../controllers/submitCashBidController");
const { submitBarterProposal } = require("../controllers/submitBarterProposalController");
const { previewBarterMath } = require("../controllers/previewBarterMathController");
const { respondToProposal } = require("../controllers/sellerRespondProposalController");
const { respondToCounterOffer, withdrawProposal } = require("../controllers/buyerCounterAndWithdrawController");
const { getIncomingProposals, getOutgoingProposals } = require("../controllers/proposalInboxController");
const encryptedChatRoutes = require("./encryptedChatRoutes");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.use(protect, requireVerifiedShop);

router.post("/cash-bid", submitCashBid);
router.post("/barter-swap", submitBarterProposal);
router.post("/barter-preview", previewBarterMath);

router.get("/incoming", getIncomingProposals);
router.get("/outgoing", getOutgoingProposals);

router.put("/:id/respond", respondToProposal);
router.put("/:id/counter-respond", respondToCounterOffer);
router.put("/:id/withdraw", withdrawProposal);

router.use("/", encryptedChatRoutes);

module.exports = router;
