const mongoose = require("mongoose");
const Listing = require("../models/Listing");
const PortContainerLot = require("../models/PortContainerLot");
const handleError = require("../utils/handleError");

exports.registerPortContainerDirectLot = async (req, res) => {
  try {
    const listingId = req.params?.listingId || req.body?.listingId;
    const {
      portTerminalName = "Karachi_Port_Kemari",
      containerSizeType = "20ft_FCL_Container",
      customsGdReferenceNo = "GD-KHI-2026-991",
      demurrageFreeDaysLeft = 3,
      directContainerDiscountPercent = 30,
    } = req.body || {};

    if (!mongoose.isValidObjectId(listingId)) return res.status(400).json({ success: false, message: "Listing ID ghalat hai!" });

    const listing = await Listing.findOne({ _id: listingId, seller: req.user._id });
    if (!listing) return res.status(404).json({ success: false, message: "Aap ki yeh listing nahi mili!" });

    const portLot = await PortContainerLot.findOneAndUpdate(
      { listing: listing._id },
      {
        listing: listing._id,
        importerSeller: req.user._id,
        portTerminalName,
        containerSizeType,
        customsGdReferenceNo: String(customsGdReferenceNo).trim(),
        demurrageFreeDaysLeft: Math.max(1, Number(demurrageFreeDaysLeft)),
        directContainerDiscountPercent: Math.max(5, Number(directContainerDiscountPercent)),
      },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message: `🚢 Port-Direct Container Lot (${portTerminalName} | ${containerSizeType}) live ho gayi! Importer ka Demurrage aur Godam kiraya dono bachenge.`,
      portContainerLot: portLot,
    });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getPortContainerLotsFeed = async (req, res) => {
  try {
    const lots = await PortContainerLot.find()
      .populate("listing", "title category totalCartons availableCartons askingClearancePrice")
      .populate("importerSeller", "city area shopCategory ratingAverage")
      .sort({ demurrageFreeDaysLeft: 1, createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({ success: true, count: lots.length, portContainerLots: lots });
  } catch (error) {
    handleError(res, error);
  }
};
