const Listing = require("../models/Listing");
const Transaction = require("../models/Transaction");
const handleError = require("../utils/handleError");

const escapeCsvCell = (val) => {
  const str = String(val ?? "").replace(/"/g, '""');
  return `"${str}"`;
};

exports.exportShopAccountingCsv = async (req, res) => {
  try {
    const exportType = String(req.params?.type || "inventory").toLowerCase();

    if (exportType === "transactions" || exportType === "wallet") {
      const txs = await Transaction.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(500).lean();
      const header = ["Transaction_ID", "Date", "Type", "Amount_PKR", "Payment_Method", "Status"].join(",");
      const rows = txs.map((t) =>
        [
          escapeCsvCell(t._id),
          escapeCsvCell(new Date(t.createdAt).toISOString().slice(0, 10)),
          escapeCsvCell(t.type),
          escapeCsvCell(t.amount),
          escapeCsvCell(t.paymentMethod),
          escapeCsvCell(t.status),
        ].join(",")
      );
      const csvContent = [header, ...rows].join("\n");
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="stockgo_wallet_khata.csv"');
      return res.status(200).send(csvContent);
    }

    const lots = await Listing.find({ seller: req.user._id }).sort({ createdAt: -1 }).limit(500).lean();
    const header = [
      "Listing_ID",
      "Product_Title",
      "Category",
      "Batch_No",
      "Total_Cartons",
      "Available_Cartons",
      "Original_Value_PKR",
      "Clearance_Price_PKR",
      "Status",
    ].join(",");

    const rows = lots.map((l) =>
      [
        escapeCsvCell(l._id),
        escapeCsvCell(l.title),
        escapeCsvCell(l.category),
        escapeCsvCell(l.batchNumber),
        escapeCsvCell(l.totalCartons),
        escapeCsvCell(l.availableCartons),
        escapeCsvCell(l.originalWholesaleValue),
        escapeCsvCell(l.askingClearancePrice),
        escapeCsvCell(l.status),
      ].join(",")
    );

    const csvContent = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="stockgo_godam_inventory.csv"');
    return res.status(200).send(csvContent);
  } catch (error) {
    handleError(res, error);
  }
};

