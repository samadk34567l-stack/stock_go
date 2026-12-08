const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const {
  registerMobileDeviceAndPushToken,
  getMobileOneCallBootstrap,
} = require("../controllers/mobileAppBootstrapController");
const { scanQrGatePassOrBatchBarcode } = require("../controllers/mobileQrScannerController");

router.post("/register-device", protect, registerMobileDeviceAndPushToken);
router.get("/bootstrap", protect, getMobileOneCallBootstrap);
router.post("/scan-qr-barcode", protect, scanQrGatePassOrBatchBarcode);
router.get("/scan-qr-barcode/:code", protect, scanQrGatePassOrBatchBarcode);

module.exports = router;
