const express = require("express");
const router = express.Router();
const { protect, adminOnly } = require("../middlewares/authMiddleware");
const { getKycList, verifyShopKYC } = require("../controllers/adminKycController");
const { getDisputedDeals, resolveDefectDispute } = require("../controllers/adminDisputeController");
const { getAdminAnalytics } = require("../controllers/adminRevenueAnalyticsController");
const investorReportRoutes = require("./investorReportRoutes");

router.use(protect, adminOnly);

router.get("/kyc", getKycList);
router.put("/kyc/:userId", verifyShopKYC);

router.get("/disputes", getDisputedDeals);
router.put("/disputes/:proposalId/resolve", resolveDefectDispute);

router.get("/analytics", getAdminAnalytics);
router.use("/", investorReportRoutes);

module.exports = router;
