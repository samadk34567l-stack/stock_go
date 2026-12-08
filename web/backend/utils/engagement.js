const Notification = require("../models/Notification");
const MobileDeviceSession = require("../models/MobileDeviceSession");
const SmartAlert = require("../models/SmartAlert");

const CITY_COORDINATES = {
  karachi: { lat: 24.8607, lng: 67.0011 },
  lahore: { lat: 31.5204, lng: 74.3587 },
  islamabad: { lat: 33.7294, lng: 73.0931 },
  rawalpindi: { lat: 33.5651, lng: 73.0169 },
  faisalabad: { lat: 31.4504, lng: 73.135 },
  multan: { lat: 30.1575, lng: 71.5249 },
  peshawar: { lat: 34.0151, lng: 71.5249 },
  quetta: { lat: 30.1798, lng: 66.975 },
  hyderabad: { lat: 25.396, lng: 68.3578 },
  gujranwala: { lat: 32.1877, lng: 74.1945 },
  sialkot: { lat: 32.4945, lng: 74.5229 },
  sukkur: { lat: 27.7052, lng: 68.8574 },
  bahawalpur: { lat: 29.3544, lng: 71.6911 },
  sargodha: { lat: 32.0836, lng: 72.6711 },
};

const normalize = (value) => String(value || "").trim().toLowerCase();

const cityPoint = (city) => CITY_COORDINATES[normalize(city)] || { lat: 30.3753, lng: 69.3451 };

const sendExpoPush = async (recipientId, title, message, data = {}) => {
  try {
    const sessions = await MobileDeviceSession.find({
      user: recipientId,
      isActive: true,
      expoPushToken: { $regex: /^ExponentPushToken\[/ },
    }).select("expoPushToken");
    if (!sessions.length || typeof fetch !== "function") return;
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(
        sessions.map((session) => ({
          to: session.expoPushToken,
          sound: "default",
          title,
          body: message,
          data,
        }))
      ),
    });
  } catch {
    // Push is best-effort; in-app notification remains the source of truth.
  }
};

const createNotification = async ({ recipient, alertType = "Deal_Update", title, message, category = "Grocery_FMCG", relatedListing = null, relatedProposal = null, newPricePKR = null }) => {
  if (!recipient || !title || !message) return null;
  const notification = await Notification.create({
    recipient,
    alertType,
    title,
    message,
    category,
    relatedListing,
    relatedProposal,
    newPricePKR,
  });
  await sendExpoPush(recipient, title, message, {
    notificationId: String(notification._id),
    listingId: relatedListing ? String(relatedListing) : null,
    proposalId: relatedProposal ? String(relatedProposal) : null,
  });
  return notification;
};

const discountPercent = (listing) => {
  const original = Number(listing.originalWholesaleValue || 0);
  const asking = Number(listing.askingClearancePrice || 0);
  if (!original || !asking || asking >= original) return 0;
  return Math.round(((original - asking) / original) * 100);
};

const alertMatchesListing = (alert, listing, sellerCity, sellerArea) => {
  if (String(alert.user) === String(listing.seller)) return false;
  if (alert.category && normalize(alert.category) !== normalize(listing.category)) return false;
  if (alert.city && normalize(alert.city) !== normalize(sellerCity)) return false;
  if (alert.area && normalize(alert.area) !== normalize(sellerArea)) return false;
  if (alert.maxPricePKR && Number(listing.askingClearancePrice) > Number(alert.maxPricePKR)) return false;
  if (alert.minDiscountPercent && discountPercent(listing) < Number(alert.minDiscountPercent)) return false;
  if (alert.keyword) {
    const haystack = normalize(`${listing.title} ${listing.batchNumber} ${listing.preferredBarterNotes || ""}`);
    if (!haystack.includes(normalize(alert.keyword))) return false;
  }
  return true;
};

const notifySmartAlertMatches = async (listing, seller = {}) => {
  try {
    const alerts = await SmartAlert.find({ isActive: true }).limit(200);
    const matches = alerts.filter((alert) => alertMatchesListing(alert, listing, seller.city, seller.area));
    await Promise.all(
      matches.map(async (alert) => {
        alert.matchedCount = Number(alert.matchedCount || 0) + 1;
        alert.lastMatchedAt = new Date();
        await alert.save();
        await createNotification({
          recipient: alert.user,
          alertType: "Smart_Alert",
          title: "Smart Alert: matching lot mil gaya",
          message: `${listing.title} aap ke alert se match karta hai. Price PKR ${listing.askingClearancePrice}.`,
          category: listing.category,
          relatedListing: listing._id,
          newPricePKR: listing.askingClearancePrice,
        });
      })
    );
    return matches.length;
  } catch {
    return 0;
  }
};

module.exports = { CITY_COORDINATES, cityPoint, createNotification, discountPercent, normalize, notifySmartAlertMatches };
