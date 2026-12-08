const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"],
      required: true,
    },
    stockType: {
      type: String,
      enum: ["Near_Expiry", "Dead_Stock", "Factory_Damaged_Seconds", "Ecommerce_Return_Stock"],
      required: true,
    },
    conditionGrade: {
      type: String,
      enum: ["Grade_A_Sealed", "Grade_B_Minor_Box_Damage", "Grade_C_Factory_Defect_OpenBox"],
      required: true,
    },
    isCorporateFactoryDirect: { type: Boolean, default: false },
    vipEarlyAccessUntil: { type: Date, default: null },
    batchNumber: { type: String, required: true, trim: true },
    expiryDate: { type: Date },
    urgencyBadge: {
      type: String,
      enum: ["Critical_Red", "Urgent_Yellow", "DeadStock_Blue"],
      default: "DeadStock_Blue",
    },
    liveBatchImages: [{ type: String, required: true }],
    totalCartons: { type: Number, required: true, min: 1 },
    availableCartons: { type: Number, required: true, min: 0 },
    allowPartialLot: { type: Boolean, default: false },
    minOrderCartons: { type: Number, default: 1, min: 1 },
    originalWholesaleValue: { type: Number, required: true, min: 1 },
    askingClearancePrice: { type: Number, required: true, min: 1 },
    minFairBidFloor: { type: Number, required: true, min: 1 },
    acceptsBarter: { type: Boolean, default: true },
    preferredBarterNotes: { type: String, trim: true },
    clearanceStage: {
      type: String,
      enum: ["Stage_0_Normal", "Stage_1_PriceDrop", "Stage_2_BarterPriority", "Stage_3_FlashPool"],
      default: "Stage_0_Normal",
    },
    isFeaturedBoost: { type: Boolean, default: false },
    autoPriceDecayEnabled: { type: Boolean, default: false },
    autoDecayFloorPrice: { type: Number, min: 0 },
    isFlashAuction: { type: Boolean, default: false },
    auctionEndsAt: { type: Date, default: null },
    highestBidPKR: { type: Number, default: 0, min: 0 },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    minBidIncrementPKR: { type: Number, default: 1000, min: 1 },
    auctionBidHistory: [
      {
        bidder: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        maskedBidderTitle: { type: String },
        bidAmountPKR: { type: Number, required: true, min: 1 },
        placedAt: { type: Date, default: Date.now },
      },
    ],
    syndicatePledges: [
      {
        buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        pledgedCartons: { type: Number, required: true, min: 1 },
        proportionalCashPKR: { type: Number, required: true, min: 1 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    watchers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    palletType: { type: String, trim: true, default: "" },
    manifestItems: [
      {
        itemName: { type: String, required: true, trim: true },
        quantity: { type: Number, required: true, min: 1 },
        condition: { type: String, trim: true, default: "Grade_A_Sealed" },
        retailValuePKR: { type: Number, default: 0, min: 0 },
        notes: { type: String, trim: true, default: "" },
      },
    ],
    viewsCount: { type: Number, default: 0, min: 0 },
    inspectionStatus: { type: String, enum: ["Not_Checked", "Verified", "Needs_Review", "Rejected"], default: "Not_Checked" },
    inspectionBadge: { type: String, trim: true, default: "" },
    verifiedInspectionAt: { type: Date, default: null },
    barcodeCode: { type: String, trim: true, default: "" },
    promotedUntil: { type: Date, default: null },
    promotionRank: { type: Number, default: 0, min: 0 },
    branchName: { type: String, trim: true, default: "" },
    saleMode: { type: String, enum: ["Fixed_Price", "Offer", "Auction", "Barter_Priority", "All_Modes"], default: "All_Modes" },
    brandProtectionMode: { type: String, enum: ["Open", "Hide_Brand", "City_Restricted", "Approved_Buyers_Only"], default: "Open" },
    restrictedCities: [{ type: String, trim: true }],
    donationEligible: { type: Boolean, default: false },
    acceptanceWindowHours: { type: Number, default: 48, min: 1, max: 720 },
    status: {
      type: String,
      enum: ["Active", "Locked_In_Deal", "Sold_Out", "Expired_Hidden"],
      default: "Active",
    },
  },
  { timestamps: true }
);

listingSchema.index({ status: 1, isFeaturedBoost: -1, createdAt: -1 });
listingSchema.index({ status: 1, category: 1, stockType: 1 });
listingSchema.index({ seller: 1, status: 1, batchNumber: 1 });
listingSchema.index({ status: 1, isFlashAuction: 1, auctionEndsAt: 1 });
listingSchema.index({ status: 1, isCorporateFactoryDirect: 1 });
listingSchema.index({ status: 1, clearanceStage: 1, urgencyBadge: 1 });
listingSchema.index(
  { title: "text", batchNumber: "text", preferredBarterNotes: "text" },
  { weights: { title: 10, batchNumber: 5, preferredBarterNotes: 2 } }
);

module.exports = mongoose.models.Listing || mongoose.model("Listing", listingSchema);
