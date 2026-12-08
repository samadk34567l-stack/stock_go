const express = require("express");
const router = express.Router();
const { protect } = require("../middlewares/authMiddleware");
const { issueCompanyReplacementGuarantee, getListingReplacementNote } = require("../controllers/companyReplacementNoteController");

router.post("/issue", protect, issueCompanyReplacementGuarantee);
router.post("/issue/:listingId", protect, issueCompanyReplacementGuarantee);
router.get("/:listingId", getListingReplacementNote);

module.exports = router;
