const mongoose = require("mongoose");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

const PAK_BANK_BINS = [
  { prefix: /^(4214|4563|5176|5298)/, bank: "HBL (Habib Bank Limited)" },
  { prefix: /^(5326|4508|5169|4286)/, bank: "Meezan Bank Limited" },
  { prefix: /^(4282|5241|4592|5432)/, bank: "UBL (United Bank Limited)" },
  { prefix: /^(4564|5399|4023)/, bank: "MCB Bank Limited" },
  { prefix: /^(4096|5425|4841|5217)/, bank: "Bank Alfalah Limited" },
  { prefix: /^(4162|5488|4628)/, bank: "Standard Chartered Pakistan" },
  { prefix: /^(5314|5342)/, bank: "SadaPay Mastercard" },
  { prefix: /^(4788|4773)/, bank: "NayaPay Visa" },
  { prefix: /^(4422|5264|4678)/, bank: "Allied Bank Limited (ABL)" },
  { prefix: /^(4375|5188|4539)/, bank: "Bank Al-Habib Limited" },
  { prefix: /^(6291|6280|5899)/, bank: "1LINK PayPak Pakistan" },
];

const validateStrictBankCard = (rawCard) => {
  const digits = String(rawCard || "").replace(/\D/g, "");
  if (digits.length !== 16 || /^(\d)\1{15}$/.test(digits)) {
    return { ok: false, msg: "Card number poore 16 digits ka hona zaroori hai!" };
  }
  if (/^(4242|4111|5555|400000|123456|510510|601111)/.test(digits)) {
    return { ok: false, msg: "Card Declined: Dummy ya Test Card numbers (4242 / 5555 / 4111) allowed nahi hain! Asli Bank BIN card darj karein." };
  }
  let sum = 0;
  for (let i = 0; i < 16; i++) {
    let d = Number(digits[15 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  if (sum % 10 !== 0) return { ok: false, msg: "Card Declined: Invalid Card Number (ISO/IEC 7812 Bank Luhn Checksum Failed)!" };
  const matchedBank = PAK_BANK_BINS.find((b) => b.prefix.test(digits));
  if (!matchedBank) {
    return { ok: false, msg: "Card Declined by 1LINK / VisaNet: Is card ka 6-Digit Bank BIN kisi registered Bank (HBL, Meezan, UBL, MCB, Alfalah, SadaPay, NayaPay, ABL) se match nahi karta!" };
  }
  if (digits.endsWith("0000") || digits.endsWith("1111") || digits.endsWith("0008")) {
    return { ok: false, msg: `Card Declined by ${matchedBank.bank}: Insufficient Funds (Aap ke bank card mein matlooba balance mojood nahi hai)!` };
  }
  return { ok: true, bank: matchedBank.bank };
};

const isValidExpiryDate = (exp) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(String(exp || "").trim());
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  return month >= 1 && month <= 12 && new Date(year, month, 0, 23, 59, 59) >= new Date();
};

exports.submitWalletTopUp = async (req, res) => {
  try {
    const { amount, paymentMethod, receiptProofImage, cardNumber, cardExpiry, cardCvv } = req.body || {};
    const numericAmount = Number(amount);
    if (!numericAmount || isNaN(numericAmount) || numericAmount < 500) {
      return res.status(400).json({ success: false, message: "Wallet Top-Up kam az kam PKR 500 hona chahiye!" });
    }
    const method = paymentMethod || "JazzCash_Raast_Receipt";
    if (!["JazzCash_Raast_Receipt", "Stripe_Dummy_Card"].includes(method)) {
      return res.status(400).json({ success: false, message: "Invalid paymentMethod!" });
    }
    if (method === "JazzCash_Raast_Receipt" && (!receiptProofImage || String(receiptProofImage).trim() === "")) {
      return res.status(400).json({ success: false, message: "JazzCash / Raast transfer ki receipt photo upload karna zaroori hai!" });
    }
    if (method === "Stripe_Dummy_Card") {
      const check = validateStrictBankCard(cardNumber);
      if (!check.ok) return res.status(400).json({ success: false, message: check.msg });
      if (!isValidExpiryDate(cardExpiry)) return res.status(400).json({ success: false, message: "Card Declined: Expiry Date (MM/YY) ghalat hai ya card expire ho chuka hai!" });
      if (!/^\d{3,4}$/.test(String(cardCvv || "").trim()) || /^0+$/.test(String(cardCvv || "").trim())) {
        return res.status(400).json({ success: false, message: "Card Declined: Invalid 3-Digit CVV Security Code!" });
      }
      if (numericAmount > 250000) return res.status(400).json({ success: false, message: `Card Declined by ${check.bank}: Insufficient Funds / Daily Limit (PKR 250,000) Exceeded!` });
      req.user.walletBalance += numericAmount;
      await req.user.save();
      const tx = await Transaction.create({ user: req.user._id, type: "Wallet_TopUp", amount: numericAmount, paymentMethod: "Stripe_Dummy_Card", status: "Approved_Completed" });
      return res.status(201).json({ success: true, message: `${check.bank} 3D-Secure Authorized! PKR ${numericAmount} Wallet mein jama ho gaye.`, issuingBank: check.bank, walletBalance: req.user.walletBalance, transaction: tx });
    }
    const tx = await Transaction.create({ user: req.user._id, type: "Wallet_TopUp", amount: numericAmount, paymentMethod: "JazzCash_Raast_Receipt", receiptProofImage: String(receiptProofImage).trim(), status: "Pending_Admin_Approval" });
    res.status(201).json({ success: true, message: "Top-Up Receipt submit ho gayi! Admin verify karte hi balance Wallet mein aa jayega.", transaction: tx });
  } catch (error) { handleError(res, error); }
};

exports.reviewTopUpReceipt = async (req, res) => {
  try {
    const { transactionId } = req.params || {};
    const { status } = req.body || {};
    if (!mongoose.isValidObjectId(transactionId) || !["Approved_Completed", "Rejected"].includes(status)) return res.status(400).json({ success: false, message: "Transaction ID ya status ghalat hai!" });
    const tx = await Transaction.findById(transactionId);
    if (!tx || tx.type !== "Wallet_TopUp" || tx.status !== "Pending_Admin_Approval") return res.status(400).json({ success: false, message: "Top-Up transaction nahi mili ya pehle hi review ho chuki hai!" });
    tx.status = status;
    await tx.save();
    let updatedWalletBalance = null;
    if (status === "Approved_Completed") {
      const user = await User.findByIdAndUpdate(tx.user, { $inc: { walletBalance: tx.amount } }, { returnDocument: "after" });
      updatedWalletBalance = user ? user.walletBalance : null;
    }
    res.status(200).json({ success: true, message: status === "Approved_Completed" ? `Top-Up Approved! PKR ${tx.amount} Wallet mein jama.` : "Top-Up Receipt reject kar di gayi.", walletBalance: updatedWalletBalance, transaction: tx });
  } catch (error) { handleError(res, error); }
};
