const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema(
  {
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      default: null,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    senderRole: {
      type: String,
      enum: ["Buyer", "Seller", "System_PriceCut_Alert"],
      default: "Buyer",
    },
    messageType: {
      type: String,
      enum: ["Deal_Chat_Message", "Inbox_PriceCut_Alert", "System_Notification"],
      default: "Deal_Chat_Message",
    },
    messageText: {
      type: String,
      default: "",
      trim: true,
    },
    audioVoiceNoteUrl: {
      type: String,
      default: null,
    },
    wasMaskedByAntiBypass: {
      type: Boolean,
      default: false,
    },
    relatedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

chatMessageSchema.index({ proposal: 1, createdAt: 1 });
chatMessageSchema.index({ recipient: 1, messageType: 1, createdAt: -1 });

module.exports = mongoose.models.ChatMessage || mongoose.model("ChatMessage", chatMessageSchema);

