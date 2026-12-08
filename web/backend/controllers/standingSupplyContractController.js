const mongoose = require("mongoose");
const StandingSupplyContract = require("../models/StandingSupplyContract");
const handleError = require("../utils/handleError");

exports.createStandingSupplyContract = async (req, res) => {
  try {
    const {
      category = "Grocery_FMCG",
      monthlyCartonsCommitment = 50,
      monthlyBudgetPKR = 100000,
      minRequiredDiscountPercent = 35,
    } = req.body || {};

    const contract = await StandingSupplyContract.create({
      discountBuyerShop: req.user._id,
      category,
      monthlyCartonsCommitment: Math.max(10, Number(monthlyCartonsCommitment)),
      monthlyBudgetPKR: Math.max(10000, Number(monthlyBudgetPKR)),
      minRequiredDiscountPercent: Math.min(80, Math.max(15, Number(minRequiredDiscountPercent))),
      city: req.user.city,
      status: "Open_For_Supplier",
    });

    res.status(201).json({
      success: true,
      message: `🏪 Bachat-Mart Monthly Supply Contract darj ho gaya! (Har mahine ${contract.monthlyCartonsCommitment} cartons @ ${contract.minRequiredDiscountPercent}%+ Off).`,
      contract,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMyStandingSupplyContracts = async (req, res) => {
  try {
    const standingContracts = await StandingSupplyContract.find({
      $or: [{ discountBuyerShop: req.user._id }, { supplierShop: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.status(200).json({
      success: true,
      message: "Aap ke Standing Supply Contracts mil gaye!",
      standingContracts,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.acceptStandingSupplyContract = async (req, res) => {
  try {
    const contractId = req.params?.contractId || req.body?.contractId;
    if (!mongoose.isValidObjectId(contractId)) return res.status(400).json({ success: false, message: "Contract ID ghalat hai!" });

    const contract = await StandingSupplyContract.findByIdAndUpdate(
      contractId,
      { supplierShop: req.user._id, status: "Active_Monthly_Supply" },
      { returnDocument: "after" }
    );
    if (!contract) return res.status(404).json({ success: false, message: "Supply Contract nahi mila!" });

    res.status(200).json({
      success: true,
      message: "🤝 Monthly Standing Supply Contract pakka ho gaya! Ab har mahine aap ka stock seedha is Bachat-Mart ko jayega.",
      contract,
    });
  } catch (error) {
    handleError(res, error);
  }
};
