const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    ownerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    shopName: { type: String, required: true, trim: true },
    shopCategory: {
      type: String,
      enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"],
      required: true,
    },
    city: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    fullAddress: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ["pending_user", "verified_shopkeeper", "bulk_liquidator", "corporate_brand_factory", "admin"],
      default: "pending_user",
    },
    isOfficialBrandFactory: { type: Boolean, default: false },
    corporateBrandType: {
      type: String,
      enum: ["None", "Multinational_Brand", "Ecommerce_Marketplace_Returns", "Local_Manufacturing_Factory"],
      default: "None",
    },
    officialBrandTitle: { type: String, default: null },
    kycStatus: { type: String, enum: ["Pending", "Approved", "Rejected"], default: "Pending" },
    requestedRole: { type: String, enum: ["verified_shopkeeper"], default: "verified_shopkeeper" },
                    kycDocumentImage: { type: String, required: true },
    hasDrugLicense: { type: Boolean, default: false },
    walletBalance: { type: Number, default: 0, min: 0 },
    hasFreeDealPass: { type: Boolean, default: true },
    fraudStrikes: { type: Number, default: 0, min: 0 },
    isBanned: { type: Boolean, default: false },
    completedDealsCount: { type: Number, default: 0, min: 0 },
    isProWholesaler: { type: Boolean, default: false },
    subscriptionPlanTier: {
      type: String,
      enum: ["Free", "Silver_Pro_3K", "Gold_Arbitrage_10K", "Enterprise_Factory_25K"],
      default: "Free",
    },
    proSubscriptionExpiresAt: { type: Date, default: null },
    murabahaCreditLimitPKR: { type: Number, default: 0, min: 0 },
    murabahaCreditUsedPKR: { type: Number, default: 0, min: 0 },
    autoBuySniperRules: [
      {
        category: { type: String, enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"], required: true },
        minDiscountPercent: { type: Number, default: 40, min: 5, max: 95 },
        conditionGrade: { type: String, enum: ["Grade_A_Sealed", "Grade_B_Minor_Box_Damage", "Grade_C_Factory_Defect_OpenBox"], default: "Grade_A_Sealed" },
        maxBudgetPKR: { type: Number, required: true, min: 1 },
        isActive: { type: Boolean, default: true },
        triggeredDealsCount: { type: Number, default: 0, min: 0 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    referralCode: { type: String, index: true },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    referralRewardsEarnedCount: { type: Number, default: 0, min: 0 },
    referralPoints: { type: Number, default: 0, min: 0 },
    hotDropAlerts: [
      {
        listingId: { type: mongoose.Schema.Types.ObjectId, ref: "Listing" },
        title: { type: String }, category: { type: String }, message: { type: String },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    ratingAverage: { type: Number, default: 5.0, min: 1, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    wantedStockRequests: [
      {
        title: { type: String, required: true },
        category: { type: String, enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"], required: true },
        neededCartons: { type: Number, required: true, min: 1 }, maxBudgetPKR: { type: Number, required: true, min: 1 },
        acceptsNearExpiry: { type: Boolean, default: true }, city: { type: String, required: true },
        area: { type: String, required: true }, status: { type: String, enum: ["Open", "Fulfilled"], default: "Open" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.password; delete ret.__v; return ret; } },
  }
);

userSchema.index({ kycStatus: 1, role: 1 });
userSchema.index({ city: 1, shopCategory: 1, kycStatus: 1, isBanned: 1 });
userSchema.index({ isOfficialBrandFactory: 1, corporateBrandType: 1 });
userSchema.index({ isProWholesaler: 1, subscriptionPlanTier: 1 });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
