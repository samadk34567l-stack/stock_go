const Listing = require("../models/Listing");
const User = require("../models/User");
const handleError = require("../utils/handleError");
const { askAiProvider, getAiProviderStatus } = require("../utils/aiProvider");

const PAID_TIERS = ["Silver_Pro_3K", "Gold_Arbitrage_10K", "Enterprise_Factory_25K"];

const isPaidUser = (user) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  const expiryOk = !user.proSubscriptionExpiresAt || new Date(user.proSubscriptionExpiresAt) > new Date();
  return expiryOk && (PAID_TIERS.includes(user.subscriptionPlanTier) || user.isProWholesaler === true);
};

const requirePaid = (req, res) => {
  if (isPaidUser(req.user)) return true;
  res.status(403).json({
    success: false,
    paidOnly: true,
    message: "AI Deal Agent sirf paid users ke liye hai. Pehle Pro/VIP plan activate karein.",
    currentPlan: req.user?.subscriptionPlanTier || "Free",
  });
  return false;
};

const daysUntil = (date) => {
  if (!date) return null;
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
};

const expiryRisk = (listing) => {
  const days = daysUntil(listing.expiryDate);
  if (days === null) return { days, level: "Unknown", action: "Expiry date add karein taake AI sahi rescue plan de sakay." };
  if (days < 0) return { days, level: "Expired", action: "Expired stock ko sale na karein; admin/compliance check karein." };
  if (days <= 15) return { days, level: "Critical", action: "Aaj hi fast-sale price, barter aur nearby buyers ko priority dein." };
  if (days <= 30) return { days, level: "High", action: "Discount barhayein, smart alert buyers ko target karein aur auction consider karein." };
  if (days <= 60) return { days, level: "Medium", action: "Balanced price rakhein aur demand monitor karein." };
  return { days, level: "Low", action: "Normal price par test karein; views kam hon to chhota discount dein." };
};

const priceAdvice = (listing) => {
  const asking = Number(listing.askingClearancePrice || 0);
  const risk = expiryRisk(listing);
  let discount = 8;
  if (risk.level === "Critical") discount = 25;
  else if (risk.level === "High") discount = 18;
  else if (risk.level === "Medium") discount = 12;
  if (listing.conditionGrade === "Grade_B_Minor_Box_Damage") discount += 5;
  if (listing.conditionGrade === "Grade_C_Factory_Defect_OpenBox") discount += 10;
  const fastSalePrice = Math.max(1, Math.round(asking * (1 - discount / 100)));
  const barterValue = Math.max(1, Math.round(asking * (1 - Math.max(5, discount - 7) / 100)));
  return { askingPricePKR: asking, suggestedDiscountPercent: discount, fastSalePricePKR: fastSalePrice, barterValuePKR: barterValue };
};

const findMatches = async (listing, currentUser) => {
  const buyers = await User.find({
    _id: { $ne: currentUser._id },
    kycStatus: "Approved",
    isBanned: false,
    shopCategory: listing.category,
  }).select("shopName city area shopCategory ratingAverage completedDealsCount wantedStockRequests").limit(8).lean();
  const wantedMatches = [];
  buyers.forEach((buyer) => {
    (buyer.wantedStockRequests || []).forEach((want) => {
      if (want.category === listing.category) wantedMatches.push({ shopName: buyer.shopName, city: buyer.city, wantedTitle: want.title, neededCartons: want.neededCartons, maxBudgetPKR: want.maxBudgetPKR });
    });
  });
  return { buyers: buyers.map((b) => ({ shopName: b.shopName, city: b.city, area: b.area, ratingAverage: b.ratingAverage, completedDealsCount: b.completedDealsCount })), wantedMatches: wantedMatches.slice(0, 5) };
};

const buildLotAdvice = async (listing, user) => {
  const risk = expiryRisk(listing);
  const price = priceAdvice(listing);
  const matches = await findMatches(listing, user);
  const fallbackText = `AI Deal Agent advice: ${listing.title} ke liye risk ${risk.level} hai. ${risk.action} Fast-sale price PKR ${price.fastSalePricePKR} aur barter value PKR ${price.barterValuePKR} suggest hai. Final deal approval aap khud dein; buyer inspection ke baad cash spot par hoga, wallet se sirf 1% seller + 1% buyer commission kategi.`;
  const ai = await askAiProvider({
    systemPrompt: "You are StockGo AI Deal Agent for Pakistani B2B deadstock and near-expiry trading. Reply in simple Roman Urdu. Suggest only; never approve a deal. Payment model: buyer inspects goods, pays cash in person; wallet only collects 1% seller and 1% buyer commission at handover.",
    userPrompt: JSON.stringify({ listing: { title: listing.title, category: listing.category, stockType: listing.stockType, expiryDate: listing.expiryDate, askingClearancePrice: listing.askingClearancePrice, availableCartons: listing.availableCartons, conditionGrade: listing.conditionGrade }, risk, price, matches }),
    fallbackText,
  });
  return { listingId: listing._id, title: listing.title, risk, price, matches, advice: ai.text, provider: ai.provider, usedExternalAi: ai.usedExternalAi };
};

exports.getAiDealAgentStatus = async (req, res) => {
  try {
    res.status(200).json({ success: true, paidAccess: isPaidUser(req.user), currentPlan: req.user.subscriptionPlanTier || "Free", provider: getAiProviderStatus(), features: ["Daily stock priority", "Near-expiry rescue plan", "Price suggestion", "Buyer/barter match", "Negotiation draft", "Ask AI"] });
  } catch (error) { handleError(res, error, "AI Deal Agent status load nahi ho saka!"); }
};

exports.getDailyPlan = async (req, res) => {
  try {
    if (!requirePaid(req, res)) return;
    const listings = await Listing.find({ seller: req.user._id, status: { $ne: "Sold" } }).sort({ expiryDate: 1, createdAt: -1 }).limit(10).lean();
    const priorities = [];
    for (const listing of listings) priorities.push(await buildLotAdvice(listing, req.user));
    priorities.sort((a, b) => (a.risk.days ?? 9999) - (b.risk.days ?? 9999));
    res.status(200).json({ success: true, provider: getAiProviderStatus(), summary: priorities.length ? "Aaj pehle near-expiry aur high-risk lots par kaam karein." : "Abhi aap ke active lots nahi hain. Pehla lot post karein, phir AI plan banayega.", priorities });
  } catch (error) { handleError(res, error, "AI daily plan nahi ban saka!"); }
};

exports.getLotAdvice = async (req, res) => {
  try {
    if (!requirePaid(req, res)) return;
    const listing = await Listing.findById(req.params.listingId).lean();
    if (!listing) return res.status(404).json({ success: false, message: "Listing nahi mili!" });
    const advice = await buildLotAdvice(listing, req.user);
    res.status(200).json({ success: true, ...advice });
  } catch (error) { handleError(res, error, "AI lot advice nahi ban saki!"); }
};

exports.createNegotiationDraft = async (req, res) => {
  try {
    if (!requirePaid(req, res)) return;
    const { listingId, buyerName = "Bhai", offeredPricePKR, cartons } = req.body || {};
    const listing = listingId ? await Listing.findById(listingId).lean() : null;
    const price = listing ? priceAdvice(listing) : null;
    const fallbackText = `Assalamualaikum ${buyerName}, ${listing ? listing.title : "is lot"} ke liye hamari best offer PKR ${offeredPricePKR || price?.fastSalePricePKR || "market rate"} hai${cartons ? `, ${cartons} cartons ke liye` : ""}. Aap aa kar maal inspect kar lein; pasand aaye to cash spot par payment ho jayegi. StockGo wallet se sirf commission kategi. Agar barter suit kare to apna stock bhi share kar dein.`;
    const ai = await askAiProvider({
      systemPrompt: "Write a polite Pakistani B2B negotiation message in Roman Urdu. Keep it short. Do not promise escrow or online product payment. Buyer inspects and pays cash in person; wallet only commission.",
      userPrompt: JSON.stringify({ buyerName, offeredPricePKR, cartons, listingTitle: listing?.title, price }),
      fallbackText,
    });
    res.status(200).json({ success: true, draft: ai.text, provider: ai.provider, usedExternalAi: ai.usedExternalAi });
  } catch (error) { handleError(res, error, "AI negotiation draft nahi ban saka!"); }
};

exports.askAiDealAgent = async (req, res) => {
  try {
    if (!requirePaid(req, res)) return;
    const question = String(req.body?.question || "").trim();
    if (!question) return res.status(400).json({ success: false, message: "Sawal likhein!" });
    const myListings = await Listing.find({ seller: req.user._id, status: { $ne: "Sold" } }).select("title category expiryDate askingClearancePrice availableCartons").limit(5).lean();
    const fallbackText = `StockGo AI Deal Agent: Aap ke sawal "${question}" par mera mashwara hai ke pehle near-expiry lots ko priority dein, price ko demand ke mutabiq rakhein, aur deal final karne se pehle buyer inspection + cash spot payment confirm karein. Wallet sirf 1% seller + 1% buyer commission ke liye hai.`;
    const ai = await askAiProvider({
      systemPrompt: "You are StockGo AI Deal Agent. Answer in simple Roman Urdu for a Pakistani shopkeeper/wholesaler. Suggest only; user approves final deal. Payment: cash in person after inspection; wallet only 1% seller + 1% buyer commission.",
      userPrompt: JSON.stringify({ question, userPlan: req.user.subscriptionPlanTier, myListings }),
      fallbackText,
    });
    res.status(200).json({ success: true, answer: ai.text, provider: ai.provider, usedExternalAi: ai.usedExternalAi });
  } catch (error) { handleError(res, error, "AI Deal Agent jawab nahi de saka!"); }
};
