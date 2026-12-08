const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const {
  calculateProportionalPricing,
  calculateBarterDifference,
  calculateCommissionPreview,
} = require("../utils/proposalHelpers");

exports.previewBarterMath = async (req, res) => {
  try {
    const { targetListingId, barterOfferedListingId, requestedCartons } = req.body || {};

    const [targetListing, buyerListing] = await Promise.all([
      Listing.findById(targetListingId),
      Listing.findById(barterOfferedListingId),
    ]);

    if (!targetListing || !buyerListing) {
      return res.status(404).json({ success: false, message: "Dono lots mein se koi lot nahi mili!" });
    }

    const cartons = requestedCartons === undefined || requestedCartons === null || requestedCartons === ""
      ? targetListing.availableCartons
      : Number(requestedCartons);
    if (!Number.isInteger(cartons) || cartons < 1 || cartons > targetListing.availableCartons) {
      return res.status(400).json({
        success: false,
        message: `requestedCartons 1 se ${targetListing.availableCartons} ke darmiyan poora number hona chahiye!`,
      });
    }
    const targetPricing = calculateProportionalPricing(targetListing, cartons);
    const barterMath = calculateBarterDifference(
      targetPricing.proportionalAskingPrice,
      buyerListing.askingClearancePrice
    );

    const targetSeller = await User.findById(targetListing.seller);
    const dealBaseValue = Math.max(targetPricing.proportionalAskingPrice, buyerListing.askingClearancePrice);
    const feePreview = calculateCommissionPreview(dealBaseValue, targetSeller, req.user);

    res.status(200).json({
      success: true,
      barterMath,
      feePreview,
    });
  } catch (error) {
    handleError(res, error);
  }
};

