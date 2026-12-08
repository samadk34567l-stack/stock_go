const express = require("express");
const router = express.Router();
const { getVerifiedCarbonCreditLedger } = require("../controllers/carbonCreditEsgLedgerController");
const { optionalAuth } = require("../middlewares/authMiddleware");

router.get("/ledger", optionalAuth, getVerifiedCarbonCreditLedger);

module.exports = router;

