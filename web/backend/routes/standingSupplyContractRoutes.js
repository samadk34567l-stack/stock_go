const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { createStandingSupplyContract, acceptStandingSupplyContract, getMyStandingSupplyContracts } = require("../controllers/standingSupplyContractController");

router.get("/my-contracts", protect, getMyStandingSupplyContracts);
router.post("/create", protect, createStandingSupplyContract);
router.post("/accept", protect, acceptStandingSupplyContract);
router.post("/accept/:contractId", protect, acceptStandingSupplyContract);

module.exports = router;
