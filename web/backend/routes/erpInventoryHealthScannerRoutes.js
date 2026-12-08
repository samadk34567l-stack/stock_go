const express = require("express");
const router = express.Router();
const { scanStoreErpInventoryHealth } = require("../controllers/erpInventoryHealthScannerController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.post("/analyze", protect, requireVerifiedShop, scanStoreErpInventoryHealth);

module.exports = router;

