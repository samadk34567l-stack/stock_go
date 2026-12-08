const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
  applyReferralCode,
  createSmartAlert,
  deleteSmartAlert,
  getDealTracking,
  getMyReferrals,
  getNearbyLots,
  getNotifications,
  getSellerAnalytics,
  getSmartAlerts,
  getTrustProfile,
  markAllNotificationsRead,
  markNotificationRead,
  toggleSmartAlert,
} = require("../controllers/engagementController");

router.use(protect);
router.get("/notifications", getNotifications);
router.put("/notifications/read-all", markAllNotificationsRead);
router.put("/notifications/:id/read", markNotificationRead);
router.get("/smart-alerts", getSmartAlerts);
router.post("/smart-alerts", createSmartAlert);
router.put("/smart-alerts/:id/toggle", toggleSmartAlert);
router.delete("/smart-alerts/:id", deleteSmartAlert);
router.get("/deal-tracking/:proposalId", getDealTracking);
router.get("/trust-profile/:userId", getTrustProfile);
router.get("/seller-analytics", getSellerAnalytics);
router.get("/nearby-lots", getNearbyLots);
router.get("/referrals/my", getMyReferrals);
router.post("/referrals/apply", applyReferralCode);

module.exports = router;
