const Listing = require("../models/Listing");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const handleError = require("../utils/handleError");

exports.toggleWatchLot = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing || listing.status !== "Active") {
      return res.status(404).json({ success: false, message: "Yeh lot active nahi hai!" });
    }
    if (String(listing.seller) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: "Aap apni hi lot ko Watchlist mein nahi daal sakte!" });
    }

    listing.watchers = listing.watchers || [];
    const userIdStr = String(req.user._id);
    const alreadyWatching = listing.watchers.some((id) => String(id) === userIdStr);

    if (alreadyWatching) {
      listing.watchers = listing.watchers.filter((id) => String(id) !== userIdStr);
    } else {
      listing.watchers.push(req.user._id);
    }
    await listing.save();

    res.status(200).json({
      success: true,
      watching: !alreadyWatching,
      watchersCount: listing.watchers.length,
      message: !alreadyWatching
        ? "Lot aap ki Watchlist mein shamil ho gayi! Jab bhi Seller 10% Price Drop karega aap ko foran alert milega."
        : "Lot aap ki Watchlist se hata di gayi.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getMyHotDropAlerts = async (req, res) => {
  try {
    const ttlNotifications = await Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(30).lean();
    const userAlerts = [...(req.user.hotDropAlerts || [])].reverse();
    const mergedAlerts = ttlNotifications.length > 0 ? ttlNotifications : userAlerts;
    res.status(200).json({
      success: true,
      count: mergedAlerts.length,
      alerts: mergedAlerts,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.boostListing = async (req, res) => {
  try {
    const BOOST_FEE = 500;
    const listing = await Listing.findOne({ _id: req.params.id, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });
    if (listing.isFeaturedBoost) {
      return res.status(400).json({ success: false, message: "Yeh listing pehle se Featured Boost par lagi hui hai!" });
    }
    if (req.user.walletBalance < BOOST_FEE) {
      return res.status(400).json({
        success: false,
        message: `Featured Boost ke liye Wallet mein PKR ${BOOST_FEE} hona zaroori hai (Mojooda Balance: PKR ${req.user.walletBalance})!`,
      });
    }

    req.user.walletBalance -= BOOST_FEE;
    await req.user.save();
    listing.isFeaturedBoost = true;
    await listing.save();

    await Transaction.create({
      user: req.user._id, type: "Featured_Boost_Fee", amount: -BOOST_FEE,
      paymentMethod: "Wallet_Internal", status: "Approved_Completed",
    });

    res.status(200).json({
      success: true,
      message: "PKR 500 kat gaye aur aap ka maal 7 din ke liye Top Featured Pin ho gaya!",
      walletBalance: req.user.walletBalance,
      listing,
    });
  } catch (error) {
    handleError(res, error);
  }
};
