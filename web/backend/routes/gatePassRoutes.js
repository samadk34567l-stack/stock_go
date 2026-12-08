const express = require("express");
const router = express.Router();
const {
  getPrintableGatePass,
  expireOverdueGatePasses,
} = require("../controllers/printableGatePassController");
const { verifyHandoverOTP } = require("../controllers/verifyHandoverOtpController");
const { reportSpotDefectAndRefund } = require("../controllers/spotDefectRefundController");
const { getShopkeeperDashboardStats } = require("../controllers/shopkeeperDashboardController");
const shopRatingAndCreditScoreRoutes = require("./shopRatingAndCreditScoreRoutes");
const taxWriteOffCertificateRoutes = require("./taxWriteOffCertificateRoutes");
const { protect, requireVerifiedShop, adminOnly } = require("../middlewares/authMiddleware");
const { uploadSingleImage } = require("../middlewares/uploadMiddleware");

router.use(protect);

router.get("/dashboard/stats", requireVerifiedShop, getShopkeeperDashboardStats);
router.post("/expire-overdue", adminOnly, expireOverdueGatePasses);

router.use("/", shopRatingAndCreditScoreRoutes);
router.use("/", taxWriteOffCertificateRoutes);

router.get("/:proposalId", getPrintableGatePass);
router.post("/:proposalId/verify-otp", requireVerifiedShop, verifyHandoverOTP);
router.post(
  "/:proposalId/spot-reject",
  requireVerifiedShop,
  uploadSingleImage("defectProofImage", "stockgo_defects"),
  reportSpotDefectAndRefund
);

module.exports = router;
