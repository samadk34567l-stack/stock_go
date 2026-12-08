const mongoose = require("mongoose");

const sniperBotRuleSchema = new mongoose.Schema(
  {
    subscriber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: String,
      enum: ["Medical", "Grocery_FMCG", "Cosmetics", "Garments", "Electronics"],
      required: true,
    },
    minDiscountPercent: {
      type: Number,
      default: 40,
      min: 10,
      max: 90,
    },
    conditionGrade: {
      type: String,
      enum: ["Grade_A_Sealed", "Grade_B_Minor_Box_Damage", "Grade_C_Factory_Defect_OpenBox"],
      default: "Grade_A_Sealed",
    },
    maxBudgetPKR: {
      type: Number,
      required: true,
      min: 1000,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    triggeredDealsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

sniperBotRuleSchema.index({ category: 1, isActive: 1, maxBudgetPKR: -1 });
sniperBotRuleSchema.index({ subscriber: 1, isActive: 1 });

module.exports = mongoose.models.SniperBotRule || mongoose.model("SniperBotRule", sniperBotRuleSchema);

