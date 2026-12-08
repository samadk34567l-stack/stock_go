const express = require("express");
const router = express.Router();
const { registerShop } = require("../controllers/registerShopController");
const { loginShop, getMe } = require("../controllers/loginShopController");
const { protect } = require("../middlewares/authMiddleware");
const { uploadSingleImage } = require("../middlewares/uploadMiddleware");

router.post("/register", uploadSingleImage("kycDocumentImage", "stockgo_kyc"), registerShop);
router.post("/login", loginShop);
router.get("/me", protect, getMe);

module.exports = router;
