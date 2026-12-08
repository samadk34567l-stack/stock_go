const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { orderSampleTrialCarton } = require("../controllers/sampleTrialCartonController");

router.post("/order-sample", protect, orderSampleTrialCarton);
router.post("/order-sample/:listingId", protect, orderSampleTrialCarton);

module.exports = router;

