const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const CompanyReplacementNote = require("../models/CompanyReplacementNote");
const handleError = require("../utils/handleError");

exports.issueCompanyReplacementGuarantee = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      companyBrandName = "Official Distributor Brand",
      unsoldReturnGuaranteePercent = 50,
      replacementWindowDays = 30,
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const returnPct = Math.min(100, Math.max(10, Number(unsoldReturnGuaranteePercent)));
    const windowDays = Math.min(90, Math.max(7, Number(replacementWindowDays)));
    const serial = `CRN-${String(listing._id).slice(-6).toUpperCase()}`;
    const termsSummary = `${windowDays} din mein agar maal na bika toh ${returnPct}% cartons Fresh Batch ke sath badal (Replace) diye jayenge!`;

    const replacementNote = await CompanyReplacementNote.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        distributorSeller: req.user._id,
        companyBrandName: String(companyBrandName).trim(),
        unsoldReturnGuaranteePercent: returnPct,
        replacementWindowDays: windowDays,
        creditParchiSerial: serial,
        termsSummary,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🔄 Company Replacement Parchi (#${serial}) Issued: '${termsSummary}' — Ab dukandar be-fikar ho kar maal uthayega!`,
      replacementNote,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getListingReplacementNote = async (req, res) => {
  try {
    const { listingId } = req.params || {};
    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    const note = await CompanyReplacementNote.findOne({ listing: listingId }).lean();
    res.status(200).json({ success: true, hasReplacementGuarantee: Boolean(note), replacementNote: note || null });
  } catch (error) {
    handleError(res, error);
  }
};
