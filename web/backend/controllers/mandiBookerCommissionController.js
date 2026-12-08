const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const BookerCommission = require("../models/BookerCommission");
const handleError = require("../utils/handleError");

exports.tagListingWithOrderBooker = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const orderBookerUserId = req.body?.orderBookerUserId || req.user?._id;
    const { mandiArea } = req.body || {};

    if (!mongoose.isValidObjectId(listingId) || !mongoose.isValidObjectId(orderBookerUserId)) {
      return res.status(400).json({ success: false, message: "listingId aur orderBookerUserId sahi dena zaroori hai!" });
    }

    const [listing, booker] = await Promise.all([
      Listing.findById(listingId),
      User.findById(orderBookerUserId),
    ]);

    if (!listing || !booker) {
      return res.status(404).json({ success: false, message: "Listing ya Order-Booker account nahi mila!" });
    }

    const record = await BookerCommission.findOneAndUpdate(
      { listing: listing._id },
      {
        orderBooker: booker._id,
        sellerShop: listing.seller,
        listing: listing._id,
        mandiArea: mandiArea ? String(mandiArea).trim() : `${booker.area}, ${booker.city}`,
        commissionRatePercent: 0.5,
        status: "Tagged_Active_Lot",
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `Mandi Order-Booker (${booker.ownerName}) is lot ke sath tag ho gaya! Deal close hote hi 0.5% Commission seedha Booker ke Wallet mein jayega.`,
      bookerCommissionRecord: record,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getBookerCommissionEarnings = async (req, res) => {
  try {
    const bookerPhone = String(req.query?.bookerPhone || "").trim();
    let booker = req.user;
    if (bookerPhone) {
      booker = await User.findOne({ phone: bookerPhone });
      if (!booker) {
        return res.status(404).json({ success: false, message: "Is phone par koi Order-Booker account nahi mila!" });
      }
    }

    const isSelf = String(booker._id) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    const filter = isSelf || isAdmin
      ? { orderBooker: booker._id }
      : { orderBooker: booker._id, sellerShop: req.user._id };

    const bookerCommissionRecords = await BookerCommission.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const totalEarnedPKR = bookerCommissionRecords
      .filter((r) => r.status === "Commission_Paid_To_Wallet")
      .reduce((sum, r) => sum + Number(r.commissionEarnedPKR || 0), 0);
    const taggedLotsCount = bookerCommissionRecords.filter((r) => r.status === "Tagged_Active_Lot").length;

    res.status(200).json({
      success: true,
      message: "Order-Booker commission ledger mil gaya!",
      bookerCommissionRecords,
      totalEarnedPKR,
      taggedLotsCount,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.claimOrderBookerDealCommission = async (req, res) => {
  try {
    const proposalId = req.params?.proposalId || req.body?.proposalId;
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal || !["GatePass_Active_48h", "Completed_Handover"].includes(proposal.status)) {
      return res.status(400).json({
        success: false,
        message: "Order-Booker Commission sirf unlocked ya completed deals par milta hai!",
      });
    }

    const bookerRecord = await BookerCommission.findOne({ listing: proposal.targetListing });
    if (!bookerRecord) {
      return res.status(404).json({ success: false, message: "Is lot par koi Mandi Order-Booker tagged nahi hai!" });
    }
    if (bookerRecord.status === "Commission_Paid_To_Wallet") {
      return res.status(400).json({ success: false, message: "Is deal ka Order-Booker Commission pehle hi ada ho chuka hai!" });
    }

    const dealValue = proposal.offeredCashAmount || 50000;
    const rewardPKR = Math.max(250, Math.round(dealValue * 0.005));

    bookerRecord.proposal = proposal._id;
    bookerRecord.commissionEarnedPKR = rewardPKR;
    bookerRecord.status = "Commission_Paid_To_Wallet";
    await bookerRecord.save();

    const updatedBooker = await User.findByIdAndUpdate(
      bookerRecord.orderBooker,
      { $inc: { walletBalance: rewardPKR } },
      { returnDocument: "after" }
    );

    res.status(200).json({
      success: true,
      message: `Mubarak ho! Mandi Order-Booker ko 0.5% Commission (PKR ${rewardPKR}) Wallet mein transfer kar diya gaya!`,
      commissionEarnedPKR: rewardPKR,
      bookerNewWalletBalancePKR: updatedBooker?.walletBalance || rewardPKR,
      bookerRecord,
    });
  } catch (error) {
    handleError(res, error);
  }
};
