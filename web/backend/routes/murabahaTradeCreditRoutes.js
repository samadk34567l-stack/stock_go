const express = require("express");
const router = express.Router();
const { executeMurabahaCreditDeal, repayMurabahaCreditFacility } = require("../controllers/murabahaTradeCreditController");
const { protect, requireVerifiedShop } = require("../middlewares/authMiddleware");

router.post("/finance-deal/:proposalId", protect, requireVerifiedShop, executeMurabahaCreditDeal);
router.post("/repay/:proposalId", protect, requireVerifiedShop, repayMurabahaCreditFacility);

module.exports = router;

