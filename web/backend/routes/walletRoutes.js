const express = require("express");
const router = express.Router();
const { submitWalletTopUp, reviewTopUpReceipt } = require("../controllers/walletTopUpController");
const { unlockDealAndContacts } = require("../controllers/dealUnlockCommissionController");
const {
  getPendingTopUps,
  getMyWalletLedger,
  subscribeProWholesaler,
} = require("../controllers/proSubscriptionAndLedgerController");

const { protect, requireVerifiedShop, adminOnly } = require("../middlewares/authMiddleware");
const { uploadSingleImage } = require("../middlewares/uploadMiddleware");

router.get("/my-ledger", protect, getMyWalletLedger);
router.post(
  "/topup",
  protect,
  requireVerifiedShop,
  uploadSingleImage("receiptProofImage", "stockgo_receipts"),
  submitWalletTopUp
);
router.post("/unlock-deal/:proposalId", protect, requireVerifiedShop, unlockDealAndContacts);
router.post("/subscribe-pro", protect, requireVerifiedShop, subscribeProWholesaler);

router.get("/admin/pending-topups", protect, adminOnly, getPendingTopUps);
router.put("/admin/topup/:transactionId", protect, adminOnly, reviewTopUpReceipt);

module.exports = router;
