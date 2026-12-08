const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { calculateDukandarCartonMunafa } = require("../controllers/mandiMunafaCalculatorController");

router.use(protect);

router.post("/calculate", calculateDukandarCartonMunafa);
router.post("/calculate/:listingId", calculateDukandarCartonMunafa);

module.exports = router;
