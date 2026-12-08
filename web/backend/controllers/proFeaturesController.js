const Listing = require("../models/Listing");
const Proposal = require("../models/Proposal");
const User = require("../models/User");
const InspectionReport = require("../models/InspectionReport");
const BarcodeStockEvent = require("../models/BarcodeStockEvent");
const SellerCrmContact = require("../models/SellerCrmContact");
const PromotedLot = require("../models/PromotedLot");
const ShopBranch = require("../models/ShopBranch");
const ShopStaffMember = require("../models/ShopStaffMember");
const DigitalChallan = require("../models/DigitalChallan");
const handleError = require("../utils/handleError");
const { askAiProvider, getAiProviderStatus } = require("../utils/aiProvider");

const CATEGORIES = ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"];
const STOCK_TYPES = ["Near_Expiry", "Dead_Stock", "Factory_Damaged_Seconds", "Ecommerce_Return_Stock"];
const CONDITIONS = ["Grade_A_Sealed", "Grade_B_Minor_Box_Damage", "Grade_C_Factory_Defect_OpenBox"];
const money = (value) => Math.round(Number(value || 0));
const isAdmin = (user) => user?.role === "admin";
const isPaid = (user) => isAdmin(user) || user?.isProWholesaler || ["Silver_Pro_3K", "Gold_Arbitrage_10K", "Enterprise_Factory_25K"].includes(user?.subscriptionPlanTier);

const parseCsv = (csvText = "") => {
  const lines = String(csvText).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim());
    const row = {};
    headers.forEach((header, index) => { row[header] = values[index] || ""; });
    return row;
  });
};

const normalizeListingRow = (row, sellerId) => {
  const totalCartons = Math.max(1, money(row.totalCartons || row.cartons || 1));
  const asking = Math.max(1, money(row.askingClearancePrice || row.price || row.askingPrice));
  const original = Math.max(asking, money(row.originalWholesaleValue || row.wholesaleValue || asking));
  return {
    seller: sellerId,
    title: String(row.title || "Bulk imported lot").trim(),
    category: CATEGORIES.includes(row.category) ? row.category : "Grocery_FMCG",
    stockType: STOCK_TYPES.includes(row.stockType) ? row.stockType : "Dead_Stock",
    conditionGrade: CONDITIONS.includes(row.conditionGrade) ? row.conditionGrade : "Grade_A_Sealed",
    batchNumber: String(row.batchNumber || `BULK-${Date.now()}-${Math.floor(Math.random() * 10000)}`).trim(),
    expiryDate: row.expiryDate ? new Date(row.expiryDate) : undefined,
    liveBatchImages: row.imageUrl ? [row.imageUrl] : ["bulk-import-placeholder"],
    totalCartons,
    availableCartons: totalCartons,
    originalWholesaleValue: original,
    askingClearancePrice: asking,
    minFairBidFloor: Math.max(1, Math.round(asking * 0.8)),
    acceptsBarter: String(row.acceptsBarter || "true") !== "false",
    preferredBarterNotes: row.preferredBarterNotes || "",
    barcodeCode: row.barcodeCode || row.batchNumber || "",
    branchName: row.branchName || "",
  };
};

exports.getProOverview = async (req, res) => {
  try {
    const [inspections, barcodeEvents, crmContacts, promoted, branches, staff, challans] = await Promise.all([
      InspectionReport.countDocuments(isAdmin(req.user) ? {} : { seller: req.user._id }),
      BarcodeStockEvent.countDocuments({ seller: req.user._id }),
      SellerCrmContact.countDocuments({ seller: req.user._id }),
      PromotedLot.countDocuments({ seller: req.user._id, status: "Active" }),
      ShopBranch.countDocuments({ owner: req.user._id }),
      ShopStaffMember.countDocuments({ owner: req.user._id }),
      DigitalChallan.countDocuments({ $or: [{ seller: req.user._id }, { buyer: req.user._id }] }),
    ]);
    res.status(200).json({ success: true, overview: { inspections, barcodeEvents, crmContacts, promoted, branches, staff, challans }, provider: getAiProviderStatus() });
  } catch (error) { handleError(res, error, "Pro features overview load nahi ho saka!"); }
};

exports.createInspection = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });
    if (!isAdmin(req.user) && String(listing.seller) !== String(req.user._id)) return res.status(403).json({ success: false, message: "Sirf seller ya admin inspection report bana sakta hai!" });
    const body = req.body || {};
    const checks = [body.photoChecked, body.expiryChecked, body.conditionChecked, body.quantityChecked].filter(Boolean).length;
    const result = body.result || (checks === 4 ? "Verified" : checks >= 2 ? "Needs_Review" : "Rejected");
    const badge = result === "Verified" ? "Verified Inspection" : result === "Needs_Review" ? "Inspection Review" : "Inspection Rejected";
    const report = await InspectionReport.create({
      listing: listing._id, seller: listing.seller, inspector: req.user._id,
      photoChecked: Boolean(body.photoChecked), expiryChecked: Boolean(body.expiryChecked), conditionChecked: Boolean(body.conditionChecked), quantityChecked: Boolean(body.quantityChecked),
      observedCartons: body.observedCartons ? money(body.observedCartons) : listing.availableCartons,
      observedExpiryDate: body.observedExpiryDate || listing.expiryDate,
      observedCondition: body.observedCondition || listing.conditionGrade,
      notes: body.notes || "", result, badge,
    });
    listing.inspectionStatus = result;
    listing.inspectionBadge = badge;
    listing.verifiedInspectionAt = result === "Verified" ? new Date() : null;
    await listing.save();
    res.status(201).json({ success: true, message: "Inspection report save ho gayi.", report });
  } catch (error) { handleError(res, error, "Inspection report nahi ban saki!"); }
};

exports.getInspections = async (req, res) => {
  try {
    const reports = await InspectionReport.find({ listing: req.params.listingId }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, reports });
  } catch (error) { handleError(res, error, "Inspection reports load nahi ho sakein!"); }
};

exports.bulkImportListings = async (req, res) => {
  try {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : parseCsv(req.body?.csvText || "");
    if (!rows.length) return res.status(400).json({ success: false, message: "CSV rows nahi milein. Header ke sath CSV bhejein." });
    const created = []; const errors = [];
    for (const [index, row] of rows.slice(0, 100).entries()) {
      try { created.push(await Listing.create(normalizeListingRow(row, req.user._id))); }
      catch (error) { errors.push({ row: index + 2, message: error.message }); }
    }
    res.status(201).json({ success: true, message: `${created.length} lots import ho gaye.`, createdCount: created.length, errorCount: errors.length, listings: created, errors });
  } catch (error) { handleError(res, error, "Bulk import fail ho gaya!"); }
};

exports.scanBarcodeStock = async (req, res) => {
  try {
    const { listingId, barcodeCode, movementType = "Count_Check", cartons = 1, branchName = "", notes = "" } = req.body || {};
    const listing = listingId ? await Listing.findById(listingId) : await Listing.findOne({ seller: req.user._id, $or: [{ barcodeCode }, { batchNumber: barcodeCode }] });
    if (!listing) return res.status(404).json({ success: false, message: "Barcode se listing nahi mili!" });
    if (!isAdmin(req.user) && String(listing.seller) !== String(req.user._id)) return res.status(403).json({ success: false, message: "Sirf apni listing scan kar sakte hain!" });
    const qty = Math.max(1, money(cartons));
    const before = listing.availableCartons;
    let after = before;
    if (movementType === "Stock_In") after = before + qty;
    if (movementType === "Stock_Out") after = Math.max(0, before - qty);
    if (movementType === "Count_Check") after = qty;
    listing.availableCartons = after;
    listing.totalCartons = Math.max(listing.totalCartons, after);
    listing.barcodeCode = barcodeCode || listing.barcodeCode || listing.batchNumber;
    if (branchName) listing.branchName = branchName;
    if (after === 0) listing.status = "Sold_Out";
    else if (listing.status === "Sold_Out") listing.status = "Active";
    await listing.save();
    const event = await BarcodeStockEvent.create({ listing: listing._id, seller: listing.seller, barcodeCode: listing.barcodeCode, movementType, cartons: qty, beforeCartons: before, afterCartons: after, branchName, notes });
    res.status(201).json({ success: true, message: "Barcode stock update ho gaya.", event, listing });
  } catch (error) { handleError(res, error, "Barcode scan fail ho gaya!"); }
};

exports.getBarcodeEvents = async (req, res) => {
  try { res.status(200).json({ success: true, events: await BarcodeStockEvent.find({ seller: req.user._id }).sort({ createdAt: -1 }).limit(50).lean() }); }
  catch (error) { handleError(res, error, "Barcode events load nahi ho sake!"); }
};

exports.getSellerCrm = async (req, res) => {
  try {
    const proposals = await Proposal.find({ seller: req.user._id }).populate("buyer", "shopName phone city area").sort({ createdAt: -1 }).limit(100).lean();
    const repeatBuyers = {};
    proposals.forEach((proposal) => {
      const id = String(proposal.buyer?._id || proposal.buyer);
      repeatBuyers[id] = repeatBuyers[id] || { buyerName: proposal.buyer?.shopName || "Buyer", buyerPhone: proposal.buyer?.phone || "", deals: 0, lastDealAt: proposal.createdAt };
      repeatBuyers[id].deals += 1;
    });
    const contacts = await SellerCrmContact.find({ seller: req.user._id }).sort({ followUpAt: 1, updatedAt: -1 }).lean();
    res.status(200).json({ success: true, contacts, repeatBuyers: Object.values(repeatBuyers).sort((a, b) => b.deals - a.deals) });
  } catch (error) { handleError(res, error, "Seller CRM load nahi ho saka!"); }
};

exports.createCrmContact = async (req, res) => {
  try {
    const contact = await SellerCrmContact.create({ seller: req.user._id, buyerName: req.body.buyerName, buyerPhone: req.body.buyerPhone || "", category: req.body.category || "", followUpAt: req.body.followUpAt || null, followUpNote: req.body.followUpNote || "", status: req.body.followUpAt ? "Follow_Up_Due" : "Active" });
    res.status(201).json({ success: true, message: "CRM contact save ho gaya.", contact });
  } catch (error) { handleError(res, error, "CRM contact save nahi ho saka!"); }
};

exports.completeCrmFollowUp = async (req, res) => {
  try {
    const contact = await SellerCrmContact.findOneAndUpdate({ _id: req.params.contactId, seller: req.user._id }, { status: "Completed", followUpAt: null }, { new: true });
    if (!contact) return res.status(404).json({ success: false, message: "CRM contact nahi mila!" });
    res.status(200).json({ success: true, message: "Follow-up complete ho gaya.", contact });
  } catch (error) { handleError(res, error, "Follow-up complete nahi ho saka!"); }
};

exports.promoteLot = async (req, res) => {
  try {
    if (!isPaid(req.user)) return res.status(403).json({ success: false, paidOnly: true, message: "Promoted Lots paid sellers ke liye hain." });
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });
    if (!isAdmin(req.user) && String(listing.seller) !== String(req.user._id)) return res.status(403).json({ success: false, message: "Sirf apna lot promote kar sakte hain!" });
    const days = Math.min(30, Math.max(1, money(req.body?.days || 7)));
    const endsAt = new Date(Date.now() + days * 86400000);
    listing.isFeaturedBoost = true; listing.promotedUntil = endsAt; listing.promotionRank = money(req.body?.rank || 1); await listing.save();
    const promotion = await PromotedLot.create({ listing: listing._id, seller: listing.seller, days, rank: listing.promotionRank, endsAt });
    res.status(201).json({ success: true, message: "Lot promote ho gaya.", promotion, listing });
  } catch (error) { handleError(res, error, "Lot promote nahi ho saka!"); }
};

exports.getPromotedLots = async (req, res) => {
  try {
    const promotions = await PromotedLot.find({ status: "Active", endsAt: { $gte: new Date() } }).populate("listing").sort({ rank: 1, createdAt: -1 }).limit(50).lean();
    res.status(200).json({ success: true, promotions });
  } catch (error) { handleError(res, error, "Promoted lots load nahi ho sake!"); }
};

exports.getBranches = async (req, res) => {
  try { res.status(200).json({ success: true, branches: await ShopBranch.find({ owner: req.user._id }).sort({ createdAt: -1 }).lean() }); }
  catch (error) { handleError(res, error, "Branches load nahi ho sakein!"); }
};

exports.createBranch = async (req, res) => {
  try { const branch = await ShopBranch.create({ owner: req.user._id, branchName: req.body.branchName, city: req.body.city || req.user.city, area: req.body.area || "", address: req.body.address || "", phone: req.body.phone || "" }); res.status(201).json({ success: true, message: "Branch save ho gayi.", branch }); }
  catch (error) { handleError(res, error, "Branch save nahi ho saki!"); }
};

exports.getStaff = async (req, res) => {
  try { res.status(200).json({ success: true, staff: await ShopStaffMember.find({ owner: req.user._id }).populate("branch").sort({ createdAt: -1 }).lean() }); }
  catch (error) { handleError(res, error, "Staff load nahi ho saka!"); }
};

exports.createStaff = async (req, res) => {
  try { const staff = await ShopStaffMember.create({ owner: req.user._id, branch: req.body.branchId || null, staffName: req.body.staffName, phone: req.body.phone || "", role: req.body.role || "Sales", canPostLots: Boolean(req.body.canPostLots), canManageDeals: Boolean(req.body.canManageDeals), canViewWallet: Boolean(req.body.canViewWallet) }); res.status(201).json({ success: true, message: "Staff member save ho gaya.", staff }); }
  catch (error) { handleError(res, error, "Staff save nahi ho saka!"); }
};

exports.createChallan = async (req, res) => {
  try {
    const proposal = await Proposal.findById(req.params.proposalId).populate("targetListing").populate("seller", "shopName").populate("buyer", "shopName");
    if (!proposal) return res.status(404).json({ success: false, message: "Proposal nahi mila!" });
    const participant = [String(proposal.seller._id), String(proposal.buyer._id)].includes(String(req.user._id));
    if (!isAdmin(req.user) && !participant) return res.status(403).json({ success: false, message: "Sirf deal parties challan bana sakti hain!" });
    const cash = money(proposal.sellerCounterCashAmount || proposal.offeredCashAmount || proposal.targetListing?.askingClearancePrice || 0);
    const sellerCommission = money(proposal.sellerCommissionPKR || cash * 0.01);
    const buyerCommission = money(proposal.buyerCommissionPKR || cash * 0.01);
    const challanNumber = `SG-${Date.now().toString().slice(-8)}`;
    const printableText = `StockGo Digital Challan ${challanNumber}\nSeller: ${proposal.seller.shopName}\nBuyer: ${proposal.buyer.shopName}\nLot: ${proposal.targetListing?.title}\nCartons: ${proposal.requestedCartons}\nCash spot amount: PKR ${cash}\nSeller commission: PKR ${sellerCommission}\nBuyer commission: PKR ${buyerCommission}\nPayment: Cash in person after inspection. Wallet only commission.`;
    const challan = await DigitalChallan.create({ proposal: proposal._id, listing: proposal.targetListing._id, seller: proposal.seller._id, buyer: proposal.buyer._id, challanNumber, cartons: proposal.requestedCartons, cashAmountPKR: cash, sellerCommissionPKR: sellerCommission, buyerCommissionPKR: buyerCommission, printableText });
    res.status(201).json({ success: true, message: "Digital challan ban gaya.", challan });
  } catch (error) { handleError(res, error, "Digital challan nahi ban saka!"); }
};

exports.getChallans = async (req, res) => {
  try { res.status(200).json({ success: true, challans: await DigitalChallan.find({ $or: [{ seller: req.user._id }, { buyer: req.user._id }] }).sort({ createdAt: -1 }).limit(50).lean() }); }
  catch (error) { handleError(res, error, "Challans load nahi ho sake!"); }
};

exports.getDemandForecast = async (req, res) => {
  try {
    const [listings, proposals, users] = await Promise.all([
      Listing.find({ status: "Active" }).select("category viewsCount expiryDate availableCartons").lean(),
      Proposal.find({}).select("targetListing createdAt").populate("targetListing", "category").lean(),
      User.find({ kycStatus: "Approved", isBanned: false }).select("wantedStockRequests").lean(),
    ]);
    const forecast = CATEGORIES.map((category) => {
      const categoryListings = listings.filter((l) => l.category === category);
      const views = categoryListings.reduce((sum, l) => sum + (l.viewsCount || 0), 0);
      const proposalCount = proposals.filter((p) => p.targetListing?.category === category).length;
      const wantedCount = users.reduce((sum, u) => sum + (u.wantedStockRequests || []).filter((w) => w.category === category && w.status === "Open").length, 0);
      const nearExpiry = categoryListings.filter((l) => l.expiryDate && new Date(l.expiryDate) < new Date(Date.now() + 45 * 86400000)).length;
      const score = Math.min(100, views + proposalCount * 8 + wantedCount * 12 + nearExpiry * 3);
      return { category, score, activeLots: categoryListings.length, views, proposalCount, wantedCount, nearExpiryLots: nearExpiry, trend: score >= 70 ? "High demand" : score >= 35 ? "Growing demand" : "Slow demand" };
    }).sort((a, b) => b.score - a.score);
    const fallbackText = `AI Demand Forecast: Sab se zyada demand ${forecast[0]?.category || "Grocery_FMCG"} mein lagti hai. Near-expiry lots ko pehle promote karein aur wanted buyers ko target karein.`;
    const ai = await askAiProvider({ systemPrompt: "Explain StockGo category demand forecast in simple Roman Urdu. Suggest only.", userPrompt: JSON.stringify(forecast), fallbackText });
    res.status(200).json({ success: true, forecast, summary: ai.text, provider: ai.provider, usedExternalAi: ai.usedExternalAi });
  } catch (error) { handleError(res, error, "Demand forecast nahi ban saka!"); }
};
