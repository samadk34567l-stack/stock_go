const Listing = require("../models/Listing");
const ErpHealthScan = require("../models/ErpHealthScan");
const handleError = require("../utils/handleError");
const { calculateDaysUntilExpiry, calculateFairBidFloor } = require("../utils/listingHelpers");

exports.scanStoreErpInventoryHealth = async (req, res) => {
  try {
    const { items, autoCreateRedListings } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "ERP Health Scan ke liye 'items' array bhejna zaroori hai!" });
    }

    const greenHealthySKUs = [];
    const yellowBarterRecommendedSKUs = [];
    const redUrgentLiquidationSKUs = [];
    const autoCreatedListings = [];

    for (const sku of items) {
      const daysLeft = sku.expiryDate ? calculateDaysUntilExpiry(sku.expiryDate) : null;
      const daysUnsold = Number(sku.daysUnsold || 0);
      const wholesaleVal = Number(sku.wholesaleValuePKR || 50000);
      const cartons = Number(sku.cartons || 10);

      if ((daysLeft !== null && daysLeft <= 60 && daysLeft >= 15) || daysUnsold >= 90) {
        const suggestedClearancePrice = Math.round(wholesaleVal * 0.58);
        const redItem = {
          title: sku.title, category: sku.category || req.user.shopCategory,
          batchNumber: sku.batchNumber || `ERP-BATCH-${Date.now()}`, cartons,
          daysLeftUntilExpiry: daysLeft, daysUnsold, wholesaleValuePKR: wholesaleVal,
          suggestedClearancePricePKR: suggestedClearancePrice, riskStatus: "RED_CRITICAL_LIQUIDATE_NOW",
          aiAction: "1-Click Flash Liquidation ya Wholesale Auction par lagayein (42% Discount Recommended).",
        };
        redUrgentLiquidationSKUs.push(redItem);

        if (autoCreateRedListings) {
          const created = await Listing.create({
            seller: req.user._id, title: String(sku.title).trim(), category: sku.category || req.user.shopCategory,
            stockType: daysLeft !== null ? "Near_Expiry" : "Dead_Stock", conditionGrade: "Grade_A_Sealed",
            batchNumber: redItem.batchNumber, expiryDate: sku.expiryDate || null, urgencyBadge: "Critical_Red",
            liveBatchImages: sku.liveBatchImages || ["https://res.cloudinary.com/demo/image/upload/sample.jpg"],
            totalCartons: cartons, availableCartons: cartons, originalWholesaleValue: wholesaleVal,
            askingClearancePrice: suggestedClearancePrice, minFairBidFloor: calculateFairBidFloor(suggestedClearancePrice),
            acceptsBarter: true, clearanceStage: "Stage_3_FlashPool", status: "Active",
          });
          autoCreatedListings.push(created);
        }
      } else if ((daysLeft !== null && daysLeft <= 120) || daysUnsold >= 45) {
        yellowBarterRecommendedSKUs.push({
          title: sku.title, category: sku.category || req.user.shopCategory, cartons,
          daysLeftUntilExpiry: daysLeft, daysUnsold, wholesaleValuePKR: wholesaleVal,
          suggestedBarterValuationPKR: Math.round(wholesaleVal * 0.78), riskStatus: "YELLOW_SLOW_MOVER_SWAP_NOW",
          aiAction: "Maal ruk raha hai! Cash loss se bachne ke liye abhi Smart Barter Swap par lagayein.",
        });
      } else {
        greenHealthySKUs.push({ title: sku.title, cartons, daysLeftUntilExpiry: daysLeft, riskStatus: "GREEN_FAST_MOVING_SAFE" });
      }
    }

    await ErpHealthScan.create({
      shop: req.user._id, totalSkusScanned: items.length, redCriticalCount: redUrgentLiquidationSKUs.length,
      yellowSlowMoverCount: yellowBarterRecommendedSKUs.length, greenHealthyCount: greenHealthySKUs.length,
      autoListedRedLotsCount: autoCreatedListings.length, redUrgentItems: redUrgentLiquidationSKUs,
    });

    res.status(200).json({
      success: true,
      message: `ERP Inventory Health Scan mukammal! (${redUrgentLiquidationSKUs.length} Critical Red, ${yellowBarterRecommendedSKUs.length} Slow-Mover Yellow, ${greenHealthySKUs.length} Healthy Green SKUs).`,
      erpHealthSummary: {
        totalSkusScanned: items.length, redCriticalCount: redUrgentLiquidationSKUs.length,
        yellowSlowMoverCount: yellowBarterRecommendedSKUs.length, greenHealthyCount: greenHealthySKUs.length,
        autoListedRedLotsCount: autoCreatedListings.length,
      },
      redUrgentLiquidationSKUs, yellowBarterRecommendedSKUs, greenHealthySKUs, autoCreatedListings,
    });
  } catch (error) {
    handleError(res, error);
  }
};
