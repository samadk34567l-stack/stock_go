const mongoose = require("mongoose");

const portContainerLotSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      unique: true,
    },
    importerSeller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    portTerminalName: {
      type: String,
      enum: [
        "Karachi_Port_Kemari",
        "Port_Qasim_Terminal",
        "Hawksbay_Truck_Adda_Godam",
        "Lahore_Mughalpura_DryPort",
        "Faisalabad_DryPort",
      ],
      required: true,
    },
    containerSizeType: {
      type: String,
      enum: ["20ft_FCL_Container", "40ft_HighCube_Container", "LCL_Bonded_Lot"],
      default: "20ft_FCL_Container",
    },
    customsGdReferenceNo: {
      type: String,
      required: true,
      trim: true,
    },
    demurrageFreeDaysLeft: {
      type: Number,
      default: 3,
      min: 1,
    },
    directContainerDiscountPercent: {
      type: Number,
      default: 30,
      min: 5,
    },
  },
  { timestamps: true }
);

portContainerLotSchema.index({ portTerminalName: 1, demurrageFreeDaysLeft: 1 });

module.exports =
  mongoose.models.PortContainerLot ||
  mongoose.model("PortContainerLot", portContainerLotSchema);
