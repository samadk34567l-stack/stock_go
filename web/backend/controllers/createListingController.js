const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");
const { evaluateStockUrgency, calculateFairBidFloor } = require("../utils/listingHelpers");
const { isOversizedDataUrl } = require("../utils/uploadLimits");
const { notifySmartAlertMatches } = require("../utils/engagement");
const { notifyFollowersOfNewListing, parseManifestItems } = require("../utils/bigFeatures");

const REQUIRED_LISTING_FIELDS = [
  "title", "category", "stockType", "conditionGrade", "batchNumber", "totalCartons", "originalWholesaleValue", "askingClearancePrice",
];

exports.createListing = async (req, res) => {
  try {
    const body = req.body || {};
    const missing = REQUIRED_LISTING_FIELDS.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === "");
    if (missing.length > 0) return res.status(400).json({ success: false, message: `Yeh fields zaroori hain: ${missing.join(", ")}` });

    if (typeof body.title !== "string" || typeof body.batchNumber !== "string") {
      return res.status(400).json({ success: false, message: "title aur batchNumber text hona chahiye!" });
    }

    let images = body.liveBatchImages;
    if (typeof images === "string" && images.trim() !== "") images = [images.trim()];
    if (!Array.isArray(images) || images.length === 0) {
      images = ["https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80"];
    }
    if (images.some((image) => typeof image !== "string" || image.trim() === "")) {
      return res.status(400).json({ success: false, message: "liveBatchImages mein sirf image URLs hona chahiye!" });
    }
    if (images.some((image) => isOversizedDataUrl(image))) {
      return res.status(413).json({
        success: false,
        message: "Image data bohat bara hai: base64 image 1MB se zyada store nahi ho sakti, file upload use karein!",
      });
    }

    if (body.category === "Medical" && !req.user.hasDrugLicense && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Pharma Lock: Medicine category mein maal lagane ke liye Verified Drug Sale License hona zaroori hai!" });
    }

    const totalCartons = Number(body.totalCartons);
    if (!Number.isInteger(totalCartons) || totalCartons < 1) return res.status(400).json({ success: false, message: "Total cartons kam az kam 1 ya us se zyada poora number hona chahiye!" });

    const allowPartialLot = body.allowPartialLot === true || body.allowPartialLot === "true";
    const minOrderCartons = allowPartialLot ? Number(body.minOrderCartons || 1) : totalCartons;
    if (allowPartialLot && (!Number.isInteger(minOrderCartons) || minOrderCartons < 1 || minOrderCartons > totalCartons)) {
      return res.status(400).json({ success: false, message: `Minimum Order Cartons (MOQ) 1 se ${totalCartons} ke darmiyan poora number hona chahiye!` });
    }

    const originalWholesaleValue = Number(body.originalWholesaleValue);
    const askingClearancePrice = Number(body.askingClearancePrice);
    if (!Number.isFinite(originalWholesaleValue) || !Number.isFinite(askingClearancePrice)) {
      return res.status(400).json({ success: false, message: "Qeemat (Price) sahi number mein likhein!" });
    }
    if (askingClearancePrice <= 0 || originalWholesaleValue <= 0) return res.status(400).json({ success: false, message: "Qeemat (Price) zero ya negative nahi ho sakti!" });
    if (askingClearancePrice >= originalWholesaleValue) return res.status(400).json({ success: false, message: "Clearance Asking Price Original Wholesale Value se kam honi chahiye!" });
    if (body.stockType === "Near_Expiry" && !body.expiryDate) return res.status(400).json({ success: false, message: "Near-Expiry maal ke liye Expiry Date dena lazmi hai!" });

    const urgencyCheck = evaluateStockUrgency(body.stockType, body.expiryDate);
    if (!urgencyCheck.isAllowed) return res.status(400).json({ success: false, message: urgencyCheck.reason });

    const minFairBidFloor = calculateFairBidFloor(askingClearancePrice);
    const discountPercent = Math.round(((originalWholesaleValue - askingClearancePrice) / originalWholesaleValue) * 100);
    const isCorporateFactoryDirect = Boolean(req.user.isOfficialBrandFactory || req.user.role === "corporate_brand_factory");
    const vipEarlyAccessUntil = discountPercent >= 50 || isCorporateFactoryDirect ? new Date(Date.now() + 2 * 60 * 60 * 1000) : null;

    let autoDecayFloorPrice = minFairBidFloor;
    if (body.autoDecayFloorPrice) {
      const parsedDecayFloor = Number(body.autoDecayFloorPrice);
      if (!Number.isFinite(parsedDecayFloor) || parsedDecayFloor < 1) {
        return res.status(400).json({ success: false, message: "autoDecayFloorPrice sahi number hona chahiye!" });
      }
      autoDecayFloorPrice = parsedDecayFloor;
    }

    const newListing = await Listing.create({
      seller: req.user._id, title: body.title.trim(), category: body.category, stockType: body.stockType,
      conditionGrade: body.conditionGrade, isCorporateFactoryDirect, vipEarlyAccessUntil,
      batchNumber: body.batchNumber.trim(),
      expiryDate: body.stockType === "Near_Expiry" ? body.expiryDate : body.expiryDate || null,
      urgencyBadge: urgencyCheck.urgencyBadge, liveBatchImages: images,
      totalCartons, availableCartons: totalCartons, allowPartialLot, minOrderCartons,
      originalWholesaleValue, askingClearancePrice, minFairBidFloor,
      autoPriceDecayEnabled: body.autoPriceDecayEnabled === true || body.autoPriceDecayEnabled === "true",
      autoDecayFloorPrice,
      acceptsBarter: body.acceptsBarter !== undefined ? (body.acceptsBarter === true || body.acceptsBarter === "true") : true,
      palletType: String(body.palletType || "").trim(),
      manifestItems: parseManifestItems(body.manifestItems || body.manifestText || []),
      preferredBarterNotes: body.preferredBarterNotes || "", clearanceStage: "Stage_0_Normal", status: "Active",
    });

    await notifySmartAlertMatches(newListing, req.user);
    await notifyFollowersOfNewListing(newListing, req.user);

    res.status(201).json({
      success: true,
      message: `Maal kamyabi se Marketplace par lag gaya! (${discountPercent}% Discount | Badge: ${urgencyCheck.urgencyBadge})`,
      pricingProtection: {
        originalWholesaleValue, askingClearancePrice, minFairBidFloor,
        quickBidOptionsForBuyer: {
          minus5Percent: Math.round(askingClearancePrice * 0.95), minus10Percent: Math.round(askingClearancePrice * 0.90),
          minus15Percent: Math.round(askingClearancePrice * 0.85), minus20PercentFloorLock: minFairBidFloor,
        },
      },
      listing: newListing,
    });
  } catch (error) {
    handleError(res, error);
  }
};
