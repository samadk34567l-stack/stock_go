const mongoose = require("mongoose");

const coldChainBatchLogSchema = new mongoose.Schema(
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
    storageZoneType: {
      type: String,
      enum: ["Chiller_2C_To_8C", "Cool_Room_15C", "Deep_Freezer_Minus18C"],
      required: true,
    },
    currentRecordedTempCelsius: {
      type: Number,
      required: true,
    },
    has24HourGeneratorBackup: {
      type: Boolean,
      default: true,
    },
    includesIcePackThermocolBox: {
      type: Boolean,
      default: true,
    },
    coldStorageVerified: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

coldChainBatchLogSchema.index({ storageZoneType: 1, coldStorageVerified: 1 });

module.exports =
  mongoose.models.ColdChainBatchLog ||
  mongoose.model("ColdChainBatchLog", coldChainBatchLogSchema);
