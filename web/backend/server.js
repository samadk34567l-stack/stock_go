require("dotenv").config();

const http = require("http");
const path = require("path");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { initSocketServer } = require("./config/socket");
const { startAutomatedScheduler } = require("./utils/backgroundScheduler");
const { applySecurityHeadersAndSanitizer, rateLimitGuard } = require("./middlewares/securityShieldMiddleware");
const { apmRequestProfiler } = require("./middlewares/apmTelemetryMiddleware");
const { compressAndETagJson } = require("./middlewares/compressionMiddleware");
const { idempotencyGuard } = require("./middlewares/idempotencyMiddleware");
const { autoCacheAndInvalidate } = require("./middlewares/cacheMiddleware");
const { corsOrigin } = require("./config/cors");
const { isProduction, validateProductionEnv } = require("./config/env");

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const listingRoutes = require("./routes/listingRoutes");
const proposalRoutes = require("./routes/proposalRoutes");
const walletRoutes = require("./routes/walletRoutes");
const gatePassRoutes = require("./routes/gatePassRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const investorReportRoutes = require("./routes/investorReportRoutes");
const priceDropAndBoostRoutes = require("./routes/priceDropAndBoostRoutes");
const smartBarterRoutes = require("./routes/smartBarterRoutes");
const wholesaleAuctionRoutes = require("./routes/wholesaleAuctionRoutes");
const brandFactoryOutletRoutes = require("./routes/brandFactoryOutletRoutes");
const aiPriceAndMatchRoutes = require("./routes/aiPriceAndMatchRoutes");
const wantedStockDemandRoutes = require("./routes/wantedStockDemandRoutes");
const groupBuySyndicateRoutes = require("./routes/groupBuySyndicateRoutes");
const encryptedChatRoutes = require("./routes/encryptedChatRoutes");
const shopRatingAndCreditScoreRoutes = require("./routes/shopRatingAndCreditScoreRoutes");
const taxWriteOffCertificateRoutes = require("./routes/taxWriteOffCertificateRoutes");

const vipTierSubscriptionRoutes = require("./routes/vipTierSubscriptionRoutes");
const autoBuySniperBotRoutes = require("./routes/autoBuySniperBotRoutes");
const cityArbitrageRadarRoutes = require("./routes/cityArbitrageRadarRoutes");
const murabahaTradeCreditRoutes = require("./routes/murabahaTradeCreditRoutes");
const erpInventoryHealthScannerRoutes = require("./routes/erpInventoryHealthScannerRoutes");
const carbonCreditEsgLedgerRoutes = require("./routes/carbonCreditEsgLedgerRoutes");

const mandiBookerCommissionRoutes = require("./routes/mandiBookerCommissionRoutes");
const seasonalClearanceMelaRoutes = require("./routes/seasonalClearanceMelaRoutes");
const partialCartonPickupRoutes = require("./routes/partialCartonPickupRoutes");
const drapAndInvoiceBadgeRoutes = require("./routes/drapAndInvoiceBadgeRoutes");

const mandiMunafaCalculatorRoutes = require("./routes/mandiMunafaCalculatorRoutes");
const bonusCartonSchemeRoutes = require("./routes/bonusCartonSchemeRoutes");
const spotChhootSettlementRoutes = require("./routes/spotChhootSettlementRoutes");
const sampleTrialCartonRoutes = require("./routes/sampleTrialCartonRoutes");
const mandiZimanatVouchRoutes = require("./routes/mandiZimanatVouchRoutes");

const godamSafaiPalletRoutes = require("./routes/godamSafaiPalletRoutes");
const coldChainStockVaultRoutes = require("./routes/coldChainStockVaultRoutes");
const transitTakafulCoverRoutes = require("./routes/transitTakafulCoverRoutes");
const standingSupplyContractRoutes = require("./routes/standingSupplyContractRoutes");
const portContainerDirectRoutes = require("./routes/portContainerDirectRoutes");
const exportLeftoverVaultRoutes = require("./routes/exportLeftoverVaultRoutes");
const bazaarPickupWindowRoutes = require("./routes/bazaarPickupWindowRoutes");
const outerBoxDampDealRoutes = require("./routes/outerBoxDampDealRoutes");
const companyReplacementNoteRoutes = require("./routes/companyReplacementNoteRoutes");
const weeklyBazarStallLotRoutes = require("./routes/weeklyBazarStallLotRoutes");
const mandiParchaPosterRoutes = require("./routes/mandiParchaPosterRoutes");
const mobileAppRoutes = require("./routes/mobileAppRoutes");
const systemTechRoutes = require("./routes/systemTechRoutes");
const engagementRoutes = require("./routes/engagementRoutes");
const bigFeaturesRoutes = require("./routes/bigFeaturesRoutes");
const aiDealAgentRoutes = require("./routes/aiDealAgentRoutes");
const proFeaturesRoutes = require("./routes/proFeaturesRoutes");
const aiAgentsRoutes = require("./routes/aiAgentsRoutes");
const gapFeaturesRoutes = require("./routes/gapFeaturesRoutes");

require("./models/User");
require("./models/Listing");
require("./models/Proposal");
require("./models/Transaction");
require("./models/WantedDemand");
require("./models/ChatMessage");
require("./models/Notification");
require("./models/AuditCertificate");
require("./models/AuctionBid");
require("./models/SyndicatePledge");
require("./models/SniperBotRule");
require("./models/MurabahaCredit");
require("./models/ErpHealthScan");
require("./models/ShopRatingReview");
require("./models/BookerCommission");
require("./models/SeasonalMelaCampaign");
require("./models/PartialPickupTrip");
require("./models/DrapAndHalalBadge");
require("./models/MandiRateCalculator");
require("./models/BonusCartonScheme");
require("./models/SpotChhootSettlement");
require("./models/SampleTrialOrder");
require("./models/MandiZimanatVouch");
require("./models/GodamSafaiPallet");
require("./models/ColdChainBatchLog");
require("./models/TransitTakafulCover");
require("./models/StandingSupplyContract");
require("./models/PortContainerLot");
require("./models/ExportLeftoverLot");
require("./models/BazaarPickupWindow");
require("./models/OuterBoxDampDeal");
require("./models/CompanyReplacementNote");
require("./models/WeeklyBazarStallLot");
require("./models/MandiParchaPoster");
require("./models/MobileDeviceSession");

const app = express();
app.disable("x-powered-by");
if (String(process.env.TRUST_PROXY || "").toLowerCase() === "true") app.set("trust proxy", 1);

app.use(
  cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Device-Platform",
      "X-App-Version",
      "X-Push-Token",
      "X-Idempotency-Key",
      "X-Request-Id",
      "If-None-Match",
    ],
    exposedHeaders: ["X-Request-Id", "X-Response-Time-Ms", "X-Cache", "ETag", "X-Idempotent-Replay"],
  })
);
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || "5mb" }));
app.use(express.urlencoded({ extended: true, limit: process.env.URLENCODED_BODY_LIMIT || "1mb" }));
app.use(apmRequestProfiler);
app.use(applySecurityHeadersAndSanitizer);
app.use(rateLimitGuard(250, 60 * 1000));
app.use(compressAndETagJson);
app.use(idempotencyGuard);
app.use(autoCacheAndInvalidate(15));

const healthHandler = (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "stockgo-api",
    dbConnected: mongoose.connection.readyState === 1,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

const readinessHandler = (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    success: dbConnected,
    status: dbConnected ? "ready" : "not_ready",
    service: "stockgo-api",
    dbConnected,
    timestamp: new Date().toISOString(),
  });
};
app.get("/ready", readinessHandler);
app.get("/api/ready", readinessHandler);

// Fail fast with a clear message when MongoDB is not connected, instead of
// letting Mongoose buffer operations (for example listings.updateMany) until
// they time out in the terminal.
app.use("/api", (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message:
        "Database connected nahi hai. Backend terminal mein MongoDB connection check karein, Atlas Network Access mein current IP add karein, phir backend restart karein.",
      dbConnected: false,
    });
  }
  return next();
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/proposals", proposalRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/gatepass", gatePassRoutes);
app.use("/api/upload", uploadRoutes);

app.use("/api/investor", investorReportRoutes);
app.use("/api/price-drop-boost", priceDropAndBoostRoutes);
app.use("/api/smart-barter", smartBarterRoutes);
app.use("/api/wholesale-auctions", wholesaleAuctionRoutes);
app.use("/api/brand-factory-outlet", brandFactoryOutletRoutes);
app.use("/api/ai-pricing-match", aiPriceAndMatchRoutes);
app.use("/api/wanted-stock-demand", wantedStockDemandRoutes);
app.use("/api/group-buy-syndicate", groupBuySyndicateRoutes);
app.use("/api/encrypted-chat", encryptedChatRoutes);
app.use("/api/rating-credit-score", shopRatingAndCreditScoreRoutes);
app.use("/api/tax-certificate", taxWriteOffCertificateRoutes);

app.use("/api/vip-subscriptions", vipTierSubscriptionRoutes);
app.use("/api/sniper-bot", autoBuySniperBotRoutes);
app.use("/api/arbitrage-radar", cityArbitrageRadarRoutes);
app.use("/api/murabaha-credit", murabahaTradeCreditRoutes);
app.use("/api/erp-scanner", erpInventoryHealthScannerRoutes);
app.use("/api/carbon-credits", carbonCreditEsgLedgerRoutes);

app.use("/api/mandi-booker", mandiBookerCommissionRoutes);
app.use("/api/seasonal-mela", seasonalClearanceMelaRoutes);
app.use("/api/partial-pickup", partialCartonPickupRoutes);
app.use("/api/drap-halal-badge", drapAndInvoiceBadgeRoutes);

app.use("/api/dukandar-munafa", mandiMunafaCalculatorRoutes);
app.use("/api/bonus-scheme", bonusCartonSchemeRoutes);
app.use("/api/spot-chhoot", spotChhootSettlementRoutes);
app.use("/api/sample-trial", sampleTrialCartonRoutes);
app.use("/api/mandi-zimanat", mandiZimanatVouchRoutes);

app.use("/api/godam-safai-pallets", godamSafaiPalletRoutes);
app.use("/api/cold-chain-vault", coldChainStockVaultRoutes);
app.use("/api/transit-takaful", transitTakafulCoverRoutes);
app.use("/api/standing-supply", standingSupplyContractRoutes);
app.use("/api/port-containers", portContainerDirectRoutes);
app.use("/api/export-leftovers", exportLeftoverVaultRoutes);
app.use("/api/bazaar-pickup-window", bazaarPickupWindowRoutes);
app.use("/api/outer-box-damp", outerBoxDampDealRoutes);
app.use("/api/company-replacement", companyReplacementNoteRoutes);
app.use("/api/weekly-bazar-stalls", weeklyBazarStallLotRoutes);
app.use("/api/mandi-parcha", mandiParchaPosterRoutes);
app.use("/api/mobile-app", mobileAppRoutes);
app.use("/api/system", systemTechRoutes);
app.use("/api/engagement", engagementRoutes);
app.use("/api/big-features", bigFeaturesRoutes);
app.use("/api/ai-deal-agent", aiDealAgentRoutes);
app.use("/api/pro-features", proFeaturesRoutes);
app.use("/api/ai-agents", aiAgentsRoutes);
app.use("/api/gap-features", gapFeaturesRoutes);

app.use("/app", express.static(path.join(__dirname, "../frontend/dist")));

app.get("/", (req, res) => {
  try {
    res.status(200).json({
      success: true,
      message: "StockGo B2B Backend API & Database is Running!",
      dbConnected: mongoose.connection.readyState === 1,
      uptimeSeconds: Math.round(process.uptime()),
    });
  } catch (error) {
    res.status(200).json({ success: true, message: "StockGo B2B API Running" });
  }
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API Route nahi mila: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  try {
    if (res.headersSent) return next(err);
    const isBodyTooLarge = err?.type === "entity.too.large" || err?.status === 413;
    const isBadJson = err instanceof SyntaxError && "body" in err;
    const isCorsError = /CORS origin/.test(err?.message || "");
    const status = isBodyTooLarge ? 413 : isBadJson ? 400 : isCorsError ? 403 : err?.status || err?.statusCode || 500;
    if (status >= 500) console.error("Unhandled Express Error:", err ? err.message : "Unknown");
    res.status(status).json({
      success: false,
      message: isBodyTooLarge
        ? "Request body bohat bara hai, size kam karke dobara try karein."
        : isBadJson
          ? "JSON format ghalat hai, request body check karein."
          : isCorsError
            ? "Yeh origin StockGo API ke liye allowed nahi hai."
            : status < 500 && err?.message
              ? err.message
              : "Server mein unexpected error aa gaya, dobara koshish karein.",
    });
  } catch (fallbackErr) {
    res.status(500).end();
  }
});

const PORT = process.env.PORT || 5000;
const httpServer = http.createServer(app);
initSocketServer(httpServer);

if (require.main === module) {
  const envCheck = validateProductionEnv();
  if (!envCheck.ok) {
    console.error("Production environment validation failed:");
    envCheck.errors.forEach((message) => console.error(`- ${message}`));
    process.exit(1);
  }

  const startServer = async () => {
    const connection = await connectDB();
    if (isProduction() && !connection) {
      console.error("Production startup aborted: MongoDB connection failed.");
      process.exit(1);
    }
    if (connection) startAutomatedScheduler();
    httpServer.listen(PORT, () => {
      console.log(`StockGo HTTP + Socket.io Server listening on port ${PORT}`);
    });
  };

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received, shutting down StockGo gracefully...`);
    const forceTimer = setTimeout(() => process.exit(1), 10000);
    if (forceTimer.unref) forceTimer.unref();
    httpServer.close(async () => {
      try {
        const { getIO } = require("./config/socket");
        const io = getIO();
        if (io) await new Promise((resolve) => io.close(resolve));
        await mongoose.disconnect();
      } catch (error) {
        console.error("Graceful shutdown error:", error.message);
      } finally {
        clearTimeout(forceTimer);
        process.exit(0);
      }
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  startServer().catch((error) => {
    console.error("StockGo startup failed:", error.message);
    process.exit(1);
  });
}

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection Guard:", reason?.message || "Unknown rejection");
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception Guard:", error?.message || "Unknown exception");
});

app.httpServer = httpServer;
module.exports = app;
