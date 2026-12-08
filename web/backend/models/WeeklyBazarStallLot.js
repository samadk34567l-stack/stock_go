const mongoose = require("mongoose");

const weeklyBazarStallLotSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      unique: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetBazarType: {
      type: String,
      enum: [
        "Jumma_Itwar_Bachat_Bazar",
        "100_Rupee_One_Price_Shop",
        "Mohalla_Kiryana_Counter_Basket",
        "Pathan_Lunda_Cosmetics_Stall",
      ],
      required: true,
    },
    microPackPricePKR: {
      type: Number,
      required: true,
      min: 2000,
      max: 50000,
    },
    loosePiecesCount: {
      type: Number,
      required: true,
      min: 12,
    },
    recommendedStallSalePricePerPiecePKR: {
      type: Number,
      required: true,
      min: 10,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

weeklyBazarStallLotSchema.index({ city: 1, targetBazarType: 1, microPackPricePKR: 1 });

module.exports =
  mongoose.models.WeeklyBazarStallLot ||
  mongoose.model("WeeklyBazarStallLot", weeklyBazarStallLotSchema);
