const mongoose = require("mongoose");

const partialPickupTripSchema = new mongoose.Schema(
  {
    proposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Proposal",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tripNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    cartonsPickedInThisTrip: {
      type: Number,
      required: true,
      min: 1,
    },
    cumulativeCartonsPicked: {
      type: Number,
      required: true,
    },
    remainingCartonsToPick: {
      type: Number,
      required: true,
    },
    vehicleNote: {
      type: String,
      default: "Local Suzuki",
      trim: true,
    },
  },
  { timestamps: true }
);

partialPickupTripSchema.index({ proposal: 1, tripNumber: 1 });

module.exports = mongoose.models.PartialPickupTrip || mongoose.model("PartialPickupTrip", partialPickupTripSchema);

