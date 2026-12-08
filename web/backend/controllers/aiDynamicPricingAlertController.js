const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const { calculateDaysUntilExpiry } = require("../utils/listingHelpers");

exports.runDynamicPricingAINotifications = async (req, res) => {
  try {
    const now = new Date();
    const activeListings = await Listing.find({ status: "Active" });

    let notificationsSentCount = 0;
    const generatedRecommendations = [];

    for (const lot of activeListings) {
      const hoursListed = Math.floor((now - new Date(lot.createdAt)) / (1000 * 60 * 60));
      const daysUntilExp = calculateDaysUntilExpiry(lot.expiryDate);
      const watchersCount = (lot.watchers || []).length;

      const needsMarkdown =
        hoursListed >= 48 ||
        watchersCount >= 1 ||
        (daysUntilExp !== null && !isNaN(daysUntilExp) && daysUntilExp <= 30);

      if (!needsMarkdown) continue;

      let suggestedDropPercent = 8;
      if (daysUntilExp !== null && !isNaN(daysUntilExp) && daysUntilExp <= 22) {
        suggestedDropPercent = 15;
      } else if (watchersCount >= 2) {
        suggestedDropPercent = 10;
      }

      const suggestedNewPricePKR = Math.max(
        lot.minFairBidFloor,
        Math.round(lot.askingClearancePrice * (1 - suggestedDropPercent / 100))
      );

      const aiAlertMessage = `🤖 Dynamic Pricing AI: Aap ki lot '${lot.title}' (${watchersCount} active watchers) abhi tak unsold hai. AI tajweez karta hai ke price PKR ${lot.askingClearancePrice} se ghata kar PKR ${suggestedNewPricePKR} (-${suggestedDropPercent}%) karein taake agle 48 ghante mein deal lock ho jaye!`;

      await User.findByIdAndUpdate(lot.seller, {
        $push: {
          hotDropAlerts: {
            $each: [
              {
                listingId: lot._id,
                title: lot.title,
                category: lot.category,
                oldPrice: lot.askingClearancePrice,
                newPrice: suggestedNewPricePKR,
                message: aiAlertMessage,
                createdAt: now,
              },
            ],
            $slice: -25,
          },
        },
      });

      notificationsSentCount += 1;
      generatedRecommendations.push({
        listingId: lot._id,
        title: lot.title,
        currentAskingPricePKR: lot.askingClearancePrice,
        aiSuggestedNewPricePKR: suggestedNewPricePKR,
        suggestedDropPercent,
        watchersCount,
        aiAlertMessage,
      });
    }

    res.status(200).json({
      success: true,
      message: `Dynamic Pricing AI ne ${notificationsSentCount} unsold lots ke Sellers ko smart price-drop notifications bhej diye hain!`,
      notificationsSentCount,
      generatedRecommendations,
    });
  } catch (error) {
    handleError(res, error);
  }
};

