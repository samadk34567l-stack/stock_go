const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { configureBazaarPickupWindow, getBazaarPickupWindow } = require("../controllers/bazaarPickupWindowController");

router.post("/configure", protect, configureBazaarPickupWindow);
router.post("/configure/:proposalId", protect, configureBazaarPickupWindow);
router.get("/:proposalId", protect, getBazaarPickupWindow);

module.exports = router;
