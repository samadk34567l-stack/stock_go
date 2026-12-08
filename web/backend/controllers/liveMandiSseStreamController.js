const Listing = require("../models/Listing");
const handleError = require("../utils/handleError");

exports.streamLiveMandiSseTicker = async (req, res) => {
  try {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");

    const latestLots = await Listing.find({ status: "Active", availableCartons: { $gt: 0 } })
      .select("title category stockType totalCartons availableCartons originalWholesaleValue askingClearancePrice urgencyBadge isFlashAuction")
      .sort({ isFeaturedBoost: -1, updatedAt: -1 })
      .limit(8)
      .lean();

    const tickerItems = latestLots.map((lot) => ({
      id: lot._id,
      title: lot.title,
      category: lot.category,
      availableCartons: lot.availableCartons,
      perCartonPKR: Math.round(lot.askingClearancePrice / Math.max(1, lot.totalCartons)),
      discountPercent: Math.max(
        5,
        Math.round(((lot.originalWholesaleValue - lot.askingClearancePrice) / lot.originalWholesaleValue) * 100)
      ),
      urgencyBadge: lot.urgencyBadge,
    }));

    const eventPayload = JSON.stringify({
      streamType: "STOCKGO_LIVE_MANDI_TICKER",
      timestamp: new Date().toISOString(),
      tickerCount: tickerItems.length,
      liveMandiRates: tickerItems,
    });

    res.write(`event: mandi_ticker\ndata: ${eventPayload}\n\n`);

    if (req.query?.once !== "false") {
      return res.end();
    }

    const interval = setInterval(() => {
      try {
        res.write(`event: heartbeat\ndata: {"ts":"${new Date().toISOString()}"}\n\n`);
      } catch (e) {
        clearInterval(interval);
      }
    }, 15000);

    req.on("close", () => clearInterval(interval));
  } catch (error) {
    handleError(res, error);
  }
};

