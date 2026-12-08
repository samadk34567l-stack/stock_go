const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { giveMandiZimanatVouch, getShopMandiZimanatProfile } = require("../controllers/mandiZimanatVouchController");

router.post("/vouch", protect, giveMandiZimanatVouch);
router.post("/vouch/:shopId", protect, giveMandiZimanatVouch);
router.get("/shop/:shopId", getShopMandiZimanatProfile);

module.exports = router;

