const Proposal = require("../models/Proposal");
const ChatMessage = require("../models/ChatMessage");
const { emitToRoom } = require("../config/socket");
const handleError = require("../utils/handleError");

const sanitizeChatMessageForAntiBypass = (rawText) => {
  if (!rawText) return { sanitizedText: "", wasMasked: false };
  let text = String(rawText).trim();
  let wasMasked = false;

  const phoneAndContactPatterns = [
    /(?:\+?92|0)?3\d{2}[\s.-]*\d{7}/gi,
    /\b\d[\d\s.-]{6,14}\d\b/g,
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi,
    /(?:wa\.me|whatsapp|call\s*me|contact\s*no|number\s*lo)/gi,
    /\b(?:zero\s*three|zeero\s*three|siffar\s*teen)\b/gi,
  ];

  for (const regex of phoneAndContactPatterns) {
    if (regex.test(text)) {
      wasMasked = true;
      text = text.replace(regex, "[🔒 HIDDEN UNTIL DEAL ACCEPT]");
    }
  }

  return { sanitizedText: text, wasMasked };
};

exports.sendProposalChatMessage = async (req, res) => {
  try {
    const { id } = req.params || {};
    const { messageText, audioVoiceNoteUrl } = req.body || {};

    if (!messageText && !audioVoiceNoteUrl) {
      return res.status(400).json({
        success: false,
        message: "Chat bhejne ke liye messageText ya audioVoiceNoteUrl dena zaroori hai!",
      });
    }

    const proposal = await Proposal.findById(id);
    if (!proposal) return res.status(404).json({ success: false, message: "Proposal nahi mila!" });

    const isBuyer = String(proposal.buyer) === String(req.user._id);
    const isSeller = String(proposal.seller) === String(req.user._id);
    if (!isBuyer && !isSeller) {
      return res.status(403).json({
        success: false,
        message: "Sirf is deal ka Buyer ya Seller hi is Encrypted Chat Room mein baat kar sakta hai!",
      });
    }

    let finalMessageText = messageText ? String(messageText).trim() : "";
    let wasMaskedByAntiBypass = false;

    if (!proposal.contactsUnlocked && finalMessageText) {
      const checkResult = sanitizeChatMessageForAntiBypass(finalMessageText);
      finalMessageText = checkResult.sanitizedText;
      wasMaskedByAntiBypass = checkResult.wasMasked;
    }

    const senderRole = isBuyer ? "Buyer" : "Seller";
    const recipientId = isBuyer ? proposal.seller : proposal.buyer;

    const savedChatDoc = await ChatMessage.create({
      proposal: proposal._id,
      sender: req.user._id,
      recipient: recipientId,
      senderRole,
      messageType: "Deal_Chat_Message",
      messageText: finalMessageText,
      audioVoiceNoteUrl: audioVoiceNoteUrl ? String(audioVoiceNoteUrl).trim() : null,
      wasMaskedByAntiBypass,
      relatedListing: proposal.targetListing,
    });

    proposal.chatMessages = proposal.chatMessages || [];
    proposal.chatMessages.push({
      sender: req.user._id, senderRole, messageText: finalMessageText,
      audioVoiceNoteUrl: savedChatDoc.audioVoiceNoteUrl, wasMaskedByAntiBypass, sentAt: savedChatDoc.createdAt,
    });
    await proposal.save();

    emitToRoom(`proposal:${proposal._id}`, "new_chat_message", savedChatDoc);
    emitToRoom(`user:${recipientId}`, "new_chat_message", savedChatDoc);

    res.status(201).json({
      success: true,
      message: wasMaskedByAntiBypass
        ? "Message bhej diya gaya! (Anti-Bypass Guard: Deal accept hone se pehle phone number ya direct contact bhejna mana hai, is liye number chhupa diya gaya hai)."
        : "Encrypted Chat Message bhej diya gaya!",
      contactsUnlocked: proposal.contactsUnlocked,
      chatMessage: savedChatDoc,
    });
  } catch (error) {
    handleError(res, error);
  }
};
