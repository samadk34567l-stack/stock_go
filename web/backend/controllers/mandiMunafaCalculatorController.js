const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const MandiRateCalculator = require("../models/MandiRateCalculator");
const handleError = require("../utils/handleError");

exports.calculateDukandarCartonMunafa = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const { unitsPerCarton = 24, printedRetailMrpPerUnitPKR } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });

    const units = Math.max(1, Number(unitsPerCarton));
    const totalCartons = Math.max(1, listing.totalCartons);
    const marketWholesalePerCartonPKR = Math.round(listing.originalWholesaleValue / totalCartons);
    const stockgoClearancePerCartonPKR = Math.round(listing.askingClearancePrice / totalCartons);
    const unitCostOnStockGoPKR = Math.round(stockgoClearancePerCartonPKR / units);
    const mrpPerUnit = printedRetailMrpPerUnitPKR
      ? Number(printedRetailMrpPerUnitPKR)
      : Math.round((marketWholesalePerCartonPKR * 1.2) / units);

    const totalRetailSalePerCartonPKR = mrpPerUnit * units;
    const dukandarNetProfitPerCartonPKR = Math.max(0, totalRetailSalePerCartonPKR - stockgoClearancePerCartonPKR);
    const dukandarRoiPercent = Math.round((dukandarNetProfitPerCartonPKR / stockgoClearancePerCartonPKR) * 100);
    const totalLotNetProfitPKR = dukandarNetProfitPerCartonPKR * listing.availableCartons;

    const sheet = await MandiRateCalculator.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        seller: listing.seller,
        unitsPerCarton: units,
        marketWholesalePerCartonPKR,
        stockgoClearancePerCartonPKR,
        printedRetailMrpPerUnitPKR: mrpPerUnit,
        dukandarNetProfitPerCartonPKR,
        dukandarRoiPercent,
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(200).json({
      success: true,
      message: `💰 Dukandar Munafa Hisab: StockGo par 1 Carton PKR ${stockgoClearancePerCartonPKR} ka parega (Mandi Rate: PKR ${marketWholesalePerCartonPKR}). Dukan par bechne se har Carton par PKR ${dukandarNetProfitPerCartonPKR} (${dukandarRoiPercent}% ROI) khalis munafa bachega!`,
      munafaBreakdown: {
        unitsPerCarton: units,
        unitPurchaseCostOnStockGoPKR: unitCostOnStockGoPKR,
        printedRetailMrpPerUnitPKR: mrpPerUnit,
        mandiWholesalePerCartonPKR: marketWholesalePerCartonPKR,
        stockgoClearancePerCartonPKR,
        dukandarNetProfitPerCartonPKR,
        dukandarRoiPercent: `${dukandarRoiPercent}%`,
        totalLotNetProfitForDukandarPKR: totalLotNetProfitPKR,
      },
      rateSheetRecord: sheet,
    });
  } catch (error) {
    handleError(res, error);
  }
};

