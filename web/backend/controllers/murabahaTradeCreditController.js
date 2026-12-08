const mongoose = require("mongoose");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const MurabahaCredit = require("../models/MurabahaCredit");
const handleError = require("../utils/handleError");
const { computeB2BCreditProfile } = require("./b2bCreditScoreController");
const { calculateCommissionPreview } = require("../utils/proposalHelpers");

const generateFourDigitOTP = () => String(Math.floor(1000 + Math.random() * 9000));
const generateGatePassCode = () => `SG-GP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

exports.executeMurabahaCreditDeal = async (req, res) => {
  try {
    const { proposalId } = req.params || {};
    if (!mongoose.isValidObjectId(proposalId)) return res.status(400).json({ success: false, message: "Proposal ID ghalat hai!" });

    const proposal = await Proposal.findById(proposalId);
    if (!proposal || proposal.status !== "Accepted_Awaiting_Fee") {
      return res.status(400).json({ success: false, message: "Murabaha Credit sirf Accepted_Awaiting_Fee deal par apply ho sakta hai!" });
    }
    if (String(proposal.buyer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Sirf is deal ka Buyer hi Murabaha Credit Facility le sakta hai!" });
    }

    const creditProfile = computeB2BCreditProfile(req.user, 100000);
    const maxCreditLimit = Math.max(req.user.murabahaCreditLimitPKR || 0, creditProfile.estimatedTradeCreditLimitPKR || 0);
    const availableCredit = maxCreditLimit - (req.user.murabahaCreditUsedPKR || 0);
    const principalPKR = proposal.offeredCashAmount || 0;
    const murabahaServiceFeePKR = Math.round(principalPKR * 0.025);
    const totalFinancedPKR = principalPKR + murabahaServiceFeePKR;

    if (totalFinancedPKR > availableCredit) {
      return res.status(400).json({
        success: false,
        message: `Aap ki available Murabaha Credit Limit (PKR ${availableCredit}) is deal (PKR ${totalFinancedPKR}) ke liye kam hai!`,
        availableCreditPKR: availableCredit, requiredCreditPKR: totalFinancedPKR,
      });
    }

    req.user.murabahaCreditLimitPKR = maxCreditLimit;
    req.user.murabahaCreditUsedPKR = (req.user.murabahaCreditUsedPKR || 0) + totalFinancedPKR;
    await req.user.save();

    const dueDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    await Promise.all([
      Transaction.create({ user: req.user._id, relatedProposal: proposal._id, type: "Murabaha_Credit_Fee", amount: -murabahaServiceFeePKR, paymentMethod: "Wallet_Internal", status: "Approved_Completed" }),
      MurabahaCredit.create({ proposal: proposal._id, buyer: req.user._id, seller: proposal.seller, principalAmountPKR: principalPKR, murabahaServiceFeePKR, totalPayablePKR: totalFinancedPKR, dueDate, status: "Active_14Day_Term" }),
    ]);

    const seller = await User.findById(proposal.seller);
    const commission = calculateCommissionPreview(principalPKR, seller || {}, req.user);
    Object.assign(proposal, {
      paymentSettlementMode: "Murabaha_14Day_Credit", murabahaServiceFeePKR, murabahaDueDate: dueDate,
      murabahaRepaid: false, sellerCommissionPKR: commission.sellerFee, buyerCommissionPKR: commission.buyerFee, platformCommissionTotal: commission.platformCommissionTotal,
      isSellerFeePaid: false, isBuyerFeePaid: false, contactsUnlocked: true,
      gatePassCode: generateGatePassCode(), gatePassExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      buyerHandoverOTP: generateFourDigitOTP(), status: "GatePass_Active_48h",
    });
    await proposal.save();

    res.status(200).json({
      success: true,
      message: `🏦 14-Day Murabaha Credit Approved! Seller ko product cash buyer spot par dega; wallet se handover par sirf 1% seller aur 1% buyer commission katega. 48h Visit Gate-Pass khul gaya hai.`,
      murabahaSummary: { principalAmountPKR: principalPKR, murabahaServiceFeePKR, totalPayableIn14DaysPKR: totalFinancedPKR, dueDate: proposal.murabahaDueDate, remainingCreditLimitPKR: maxCreditLimit - req.user.murabahaCreditUsedPKR },
      proposal,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.repayMurabahaCreditFacility = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.proposalId);
    if (!proposal || proposal.paymentSettlementMode !== "Murabaha_14Day_Credit" || proposal.murabahaRepaid) {
      return res.status(400).json({ success: false, message: "Yeh Murabaha Credit deal mojood nahi ya pehle hi repay ho chuki hai!" });
    }
    const totalPayable = (proposal.offeredCashAmount || 0) + (proposal.murabahaServiceFeePKR || 0);
    if (req.user.walletBalance < totalPayable) {
      return res.status(400).json({ success: false, message: `Murabaha repayment (PKR ${totalPayable}) ke liye Wallet balance kam hai!` });
    }
    req.user.walletBalance -= totalPayable;
    req.user.murabahaCreditUsedPKR = Math.max(0, (req.user.murabahaCreditUsedPKR || 0) - totalPayable);
    await req.user.save();
    proposal.murabahaRepaid = true;
    await Promise.all([
      proposal.save(),
      MurabahaCredit.findOneAndUpdate({ proposal: proposal._id }, { status: "Repaid_Completed", repaidAt: new Date() }),
    ]);
    res.status(200).json({ success: true, message: `Alhamdulillah! PKR ${totalPayable} Murabaha Credit repay ho gaya!`, remainingWalletBalance: req.user.walletBalance });
  } catch (error) {
    handleError(res, error);
  }
};
