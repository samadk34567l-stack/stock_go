const mongoose = require("mongoose");
const User = require("../models/User");
const MandiZimanatVouch = require("../models/MandiZimanatVouch");
const handleError = require("../utils/handleError");

exports.giveMandiZimanatVouch = async (req, res) => {
  try {
    const endorsedShopId = req.params?.shopId || req.body?.endorsedShopId;
    const { bazaarName, yearsKnownInMandi = 3, zimanatNote } = req.body || {};

    if (!mongoose.isValidObjectId(endorsedShopId)) {
      return res.status(400).json({ success: false, message: "Dukandar ki Shop ID ghalat hai!" });
    }
    if (String(endorsedShopId) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Aap apni hi dukan ki Zimanat nahi de sakte!" });
    }

    const endorsedShop = await User.findById(endorsedShopId);
    if (!endorsedShop) return res.status(404).json({ success: false, message: "Dukandar nahi mila!" });

    const vouch = await MandiZimanatVouch.findOneAndUpdate(
      { voucherShop: req.user._id, endorsedShop: endorsedShop._id },
      {
        voucherShop: req.user._id,
        endorsedShop: endorsedShop._id,
        bazaarName: bazaarName ? String(bazaarName).trim() : `${endorsedShop.area}, ${endorsedShop.city}`,
        city: endorsedShop.city,
        yearsKnownInMandi: Math.max(1, Number(yearsKnownInMandi)),
        zimanatNote: zimanatNote ? String(zimanatNote).trim() : "Pakki Mandi Party - Verified By Local Tajir",
      },
      { upsert: true, returnDocument: "after" }
    );

    const totalVouches = await MandiZimanatVouch.countDocuments({ endorsedShop: endorsedShop._id });
    if (totalVouches >= 2) {
      endorsedShop.murabahaCreditLimitPKR = Math.max(endorsedShop.murabahaCreditLimitPKR || 0, 250000);
      await endorsedShop.save();
    }

    res.status(201).json({
      success: true,
      message: `🤝 Bazaar Zimanat Darj: Aap ne '${endorsedShop.shopName}' ki Mandi Zimanat de di! (Total Bazaar Zimanats: ${totalVouches}${totalVouches >= 2 ? " — Pakki Mandi Party Badge & PKR 250,000 Credit Limit Unlocked!" : ""})`,
      totalMandiVouchesCount: totalVouches,
      pakkiMandiPartyBadgeUnlocked: totalVouches >= 2,
      vouch,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getShopMandiZimanatProfile = async (req, res) => {
  try {
    const { shopId } = req.params || {};
    if (!mongoose.isValidObjectId(shopId)) return res.status(400).json({ success: false, message: "Shop ID ghalat hai!" });

    const vouches = await MandiZimanatVouch.find({ endorsedShop: shopId })
      .populate("voucherShop", "shopName ownerName city area shopCategory ratingAverage")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      totalVouchesCount: vouches.length,
      pakkiMandiPartyBadge: vouches.length >= 2,
      vouches,
    });
  } catch (error) {
    handleError(res, error);
  }
};

