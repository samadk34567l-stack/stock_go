const mongoose = require("mongoose");
const { isProduction } = require("./env");

let listenerRegistered = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const connectDB = async () => {
  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
    return mongoose.connection;
  }

  if (!listenerRegistered) {
    mongoose.connection.on("error", (err) => {
      console.error("MongoDB Runtime Connection Error:", err.message);
    });
    listenerRegistered = true;
  }

  if (!process.env.MONGO_URI) {
    console.error("MongoDB connection skipped: MONGO_URI is not configured.");
    return null;
  }

  const configuredRetries = Number.parseInt(process.env.DB_CONNECT_RETRIES || "", 10);
  const maxAttempts = Number.isInteger(configuredRetries) && configuredRetries > 0
    ? configuredRetries
    : isProduction() ? 5 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI, {
        dbName: process.env.MONGO_DB_NAME || "stockgo_db",
        maxPoolSize: 25,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 15000,
        socketTimeoutMS: 45000,
      });

      console.log(`MongoDB Connected Successfully: ${conn.connection.host} (DB: ${conn.connection.name})`);
      return conn.connection;
    } catch (error) {
      console.error(`MongoDB Initial Connection Error (attempt ${attempt}/${maxAttempts}): ${error.message}`);
      if (attempt < maxAttempts) await sleep(Math.min(2000 * attempt, 10000));
    }
  }

  return null;
};

module.exports = connectDB;
