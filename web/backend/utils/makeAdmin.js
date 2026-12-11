require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");

const email = (process.argv[2] || "").trim().toLowerCase();
const confirmed = process.argv[3] === "--confirm";

if (!email || !confirmed) {
  console.log("Istemal: node utils/makeAdmin.js aapki@email.com --confirm");
  console.log("Yeh command sirf trusted operator apni machine par chalaye; --confirm ke baghair koi change nahi hoga.");
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error("MakeAdmin Error: MONGO_URI configured nahi hai.");
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.MONGO_DB_NAME || "stockgo_db",
      serverSelectionTimeoutMS: 15000,
    });
    const user = await User.findOneAndUpdate(
      { email },
      { role: "admin", kycStatus: "Approved" },
      { returnDocument: "after" }
    );
    console.log(user ? `${user.email} ab Admin hai.` : `Is email ka koi user nahi mila: ${email}`);
    await mongoose.disconnect();
    process.exit(user ? 0 : 1);
  } catch (error) {
    console.error("MakeAdmin Error:", error.message);
    try { await mongoose.disconnect(); } catch {}
    process.exit(1);
  }
})();
