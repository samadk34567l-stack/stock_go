const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { generateWhatsAppMandiParcha } = require("../controllers/mandiParchaPosterController");

router.use(protect);

router.post("/generate", generateWhatsAppMandiParcha);
router.post("/generate/:listingId", generateWhatsAppMandiParcha);
router.get("/generate/:listingId", generateWhatsAppMandiParcha);

module.exports = router;
