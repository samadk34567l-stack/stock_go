const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { registerPortContainerDirectLot, getPortContainerLotsFeed } = require("../controllers/portContainerDirectController");

router.get("/feed", getPortContainerLotsFeed);
router.post("/register", protect, registerPortContainerDirectLot);
router.post("/register/:listingId", protect, registerPortContainerDirectLot);

module.exports = router;
