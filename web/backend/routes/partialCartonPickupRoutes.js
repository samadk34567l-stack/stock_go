const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { recordPartialCartonPickupTrip, getGatePassPickupTrips } = require("../controllers/partialCartonPickupController");

router.post("/record-trip", protect, recordPartialCartonPickupTrip);
router.post("/record-trip/:proposalId", protect, recordPartialCartonPickupTrip);
router.get("/trips/:proposalId", protect, getGatePassPickupTrips);

module.exports = router;
