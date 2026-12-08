const express = require("express");
const router = express.Router();
const { getInvestorReport } = require("../controllers/investorReportController");
const { protect, adminOnly } = require("../middlewares/authMiddleware");

router.get("/investor-report", protect, adminOnly, getInvestorReport);

module.exports = router;

