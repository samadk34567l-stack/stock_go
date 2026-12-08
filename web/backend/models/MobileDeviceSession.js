const mongoose = require("mongoose");

const mobileDeviceSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expoPushToken: {
      type: String,
      default: null,
      trim: true,
    },
    fcmDeviceToken: {
      type: String,
      default: null,
      trim: true,
    },
    platform: {
      type: String,
      enum: ["android", "ios", "web"],
      default: "android",
    },
    appVersion: {
      type: String,
      default: "1.0.0",
      trim: true,
    },
    deviceModel: {
      type: String,
      default: "Mobile_Phone",
      trim: true,
    },
    lowDataMode3G: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

mobileDeviceSessionSchema.index({ user: 1, isActive: 1 });
mobileDeviceSessionSchema.index({ expoPushToken: 1 });

module.exports =
  mongoose.models.MobileDeviceSession ||
  mongoose.model("MobileDeviceSession", mobileDeviceSessionSchema);
