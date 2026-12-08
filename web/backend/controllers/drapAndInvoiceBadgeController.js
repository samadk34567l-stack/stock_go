const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const DrapAndHalalBadge = require("../models/DrapAndHalalBadge");
const handleError = require("../utils/handleError");

exports.submitDrapOrPurchaseInvoiceBadge = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      complianceAuthority = "Original_Distributor_Invoice",
      registrationOrInvoiceNumber,
      manufacturerOrDistributorName,
      invoiceOrCertificatePhotoUrl,
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    if (!registrationOrInvoiceNumber || !manufacturerOrDistributorName) {
      return res.status(400).json({
        success: false,
        message: "registrationOrInvoiceNumber aur manufacturerOrDistributorName dena zaroori hai!",
      });
    }

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const badgeDoc = await DrapAndHalalBadge.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: req.user._id,
        complianceAuthority,
        registrationOrInvoiceNumber: String(registrationOrInvoiceNumber).trim(),
        manufacturerOrDistributorName: String(manufacturerOrDistributorName).trim(),
        invoiceOrCertificatePhotoUrl:
          invoiceOrCertificatePhotoUrl || "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        isVerifiedGenuineBadge: true,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🏥 Genuine Stock Verification Badge (${complianceAuthority} - #${badgeDoc.registrationOrInvoiceNumber}) lot par lag gaya!`,
      complianceBadge: badgeDoc,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getListingComplianceBadge = async (req, res) => {
  try {
    const { listingId } = req.params || {};
    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    const badge = await DrapAndHalalBadge.findOne({ listing: listingId }).lean();
    res.status(200).json({
      success: true,
      hasVerifiedComplianceBadge: Boolean(badge),
      complianceBadge: badge || null,
    });
  } catch (error) {
    handleError(res, error);
  }
};
