const express = require("express");
const router = express.Router();
const { getLiquidationTaxCertificate } = require("../controllers/taxWriteOffCertificateController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.get("/:proposalId/liquidation-certificate", protect, requireVerifiedShop, getLiquidationTaxCertificate);

module.exports = router;

