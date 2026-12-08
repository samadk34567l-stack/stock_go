const express = require("express");
const router = express.Router();
const { sendProposalChatMessage } = require("../controllers/sendEncryptedChatController");
const { getProposalChatRoom } = require("../controllers/getEncryptedChatRoomController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");
const { uploadSingleImage } = require("../middlewares/uploadMiddleware");

router.get("/:id/chat", protect, requireVerifiedShop, getProposalChatRoom);
router.post(
  "/:id/chat",
  protect,
  requireVerifiedShop,
  uploadSingleImage("audioVoiceNoteUrl", "stockgo_chat_audio"),
  sendProposalChatMessage
);

module.exports = router;
