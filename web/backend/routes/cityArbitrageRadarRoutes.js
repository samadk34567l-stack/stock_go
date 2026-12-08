const express = require("express");
const router = express.Router();
const { getCityToCityArbitrageRadar } = require("../controllers/cityArbitrageRadarController");
const { optionalAuth } = require("../middlewares/authMiddleware");

router.get("/opportunities", optionalAuth, getCityToCityArbitrageRadar);

module.exports = router;

