const text = (key, label, placeholder = "") => ({ key, label, placeholder });
const num = (key, label, placeholder = "") => ({ key, label, placeholder, keyboardType: "number-pad", numeric: true });
const id = (key, label) => ({ key, label, placeholder: "ID yahan likhein", pathParam: true, autoCapitalize: "none" });
const query = (key, label, placeholder = "") => ({ key, label, placeholder, query: true });

const feature = (id, title, subtitle, group, icon, config = {}) => ({ id, title, subtitle, group, icon, ...config });

export const WORK_AREA_GROUPS = [
  { id: "marketplace", title: "Marketplace", subtitle: "Buy live lots" },
  { id: "sell", title: "Sell & Inventory", subtitle: "List and manage your stock" },
  { id: "deals", title: "Deals & Proposals", subtitle: "Negotiate and hand over" },
  { id: "wallet", title: "Wallet & Credit", subtitle: "Money, unlocks and trust" },
  { id: "mandi", title: "Logistics & Mandi", subtitle: "Mandi services and movement" },
  { id: "ai", title: "AI & Enterprise", subtitle: "Smart tools for bigger traders" },
  { id: "admin", title: "Admin & Investor", subtitle: "Control center", adminOnly: true },
  { id: "account", title: "Help & Account", subtitle: "Profile, QR and mobile tools" },
];

export const FEATURES = [
  feature("live-marketplace", "Live Marketplace", "Browse dead-stock & near-expiry lots", "marketplace", "LM", {
    load: { method: "GET", path: "/api/listings/feed", fields: [query("search", "Search", "Lot, brand, batch"), query("category", "Category", "General")] },
  }),
  feature("live-auctions", "Live Auctions", "Bid in timed wholesale auctions", "marketplace", "LA", { screen: "LiveAuctions",
    load: { method: "GET", path: "/api/wholesale-auctions/auctions/live" },
    action: { method: "POST", path: "/api/wholesale-auctions/{listingId}/auction/bid", button: "Bid lagayein", fields: [id("listingId", "Auction listing ID"), num("bidAmountPKR", "Bid amount PKR")] },
  }),
  feature("start-auction", "Start Auction", "Apne lot par 24h neelami start karein", "marketplace", "SA", {
    action: { method: "POST", path: "/api/wholesale-auctions/{listingId}/auction/start", button: "Auction start karein", fields: [id("listingId", "Listing ID"), num("durationHours", "Duration hours", "24"), num("minBidIncrementPKR", "Min bid increment PKR", "1000")] },
  }),
  feature("wanted-stock", "Wanted Stock", "Post demand, find sellers", "marketplace", "WS", { screen: "WantedStock",
    load: { method: "GET", path: "/api/wanted-stock-demand/wanted/board", fields: [query("search", "Search"), query("category", "Category")] },
    action: { method: "POST", path: "/api/wanted-stock-demand/wanted/create", button: "Demand post karein", fields: [text("title", "Demand title"), text("category", "Category", "Grocery_FMCG"), num("neededCartons", "Needed cartons"), text("city", "City", "Karachi"), text("area", "Area", "Jodia Bazaar"), num("maxBudgetPKR", "Max budget PKR")] },
  }),
  feature("syndicate", "Group Buy Syndicate", "Split big lots with other shops", "marketplace", "GB", {
    load: { method: "GET", path: "/api/group-buy-syndicate/{listingId}/syndicate-status", fields: [id("listingId", "Listing ID")] },
    action: { method: "POST", path: "/api/group-buy-syndicate/{listingId}/syndicate-pledge", button: "Cartons pledge karein", fields: [id("listingId", "Listing ID"), num("pledgedCartons", "Pledged cartons")] },
  }),

  feature("post-lot", "Post a Lot", "List stock with batch & expiry", "sell", "PL", { screen: "PostLot" }),
  feature("my-godam", "My Godam", "Your lots, price drops & boosts", "sell", "MG", { screen: "MyGodam",
    load: { method: "GET", path: "/api/listings/my/inventory" },
  }),
  feature("price-drop", "Price Drop & Watch", "Lot price drop ya watchlist update", "sell", "PD", {
    action: { method: "PUT", path: "/api/price-drop-boost/{listingId}/price-drop", button: "Price drop karein", fields: [id("listingId", "Listing ID")] },
  }),
  feature("watch-lot", "Watch Lot", "Lot ko watchlist mein rakhein", "sell", "WL", {
    action: { method: "POST", path: "/api/price-drop-boost/{listingId}/watch", button: "Watch update karein", fields: [id("listingId", "Listing ID")] },
  }),
  feature("munafa", "Munafa Calculator", "Per unit munafa hisab karein", "sell", "MC", {
    action: { method: "POST", path: "/api/dukandar-munafa/calculate/{listingId}", button: "Munafa calculate karein", fields: [id("listingId", "Listing ID"), num("unitsPerCarton", "Units per carton", "24")] },
  }),
  feature("mandi-parcha", "Mandi Parcha", "WhatsApp parcha code banayein", "sell", "MP", {
    action: { method: "POST", path: "/api/mandi-parcha/generate/{listingId}", button: "Parcha banayein", fields: [id("listingId", "Listing ID")] },
  }),
  feature("photo-upload", "Photo Upload", "Mobile base64 photo upload", "sell", "UP", {
    action: { method: "POST", path: "/api/upload/mobile-base64", button: "Photo upload karein", fields: [text("base64Data", "Base64 image data", "data:image/jpeg;base64,...")] },
  }),
  feature("csv-export", "Inventory CSV", "Godam inventory export", "sell", "CSV", {
    load: { method: "GET", path: "/api/system/export-csv/inventory" },
  }),

  feature("incoming-deals", "Incoming Proposals", "Buyers ki offers dekhein", "deals", "IN", {
    load: { method: "GET", path: "/api/proposals/incoming" },
  }),
  feature("outgoing-deals", "Outgoing Proposals", "Apni bheji offers dekhein", "deals", "OUT", {
    load: { method: "GET", path: "/api/proposals/outgoing" },
  }),
  feature("cash-bid", "Cash Bid", "Lot par cash offer bhejein", "deals", "CB", {
    action: { method: "POST", path: "/api/proposals/cash-bid", button: "Cash bid bhejein", fields: [text("targetListingId", "Target listing ID"), num("requestedCartons", "Requested cartons"), num("offeredCashAmount", "Offered cash PKR")] },
  }),
  feature("barter-preview", "Barter Preview", "Barter hisab pehle check karein", "deals", "BP", {
    action: { method: "POST", path: "/api/proposals/barter-preview", button: "Barter hisab dekhein", fields: [text("targetListingId", "Target listing ID"), text("barterOfferedListingId", "Your offered listing ID"), num("requestedCartons", "Requested cartons")] },
  }),
  feature("barter-swap", "Barter Swap", "Barter offer bhejein", "deals", "BS", {
    action: { method: "POST", path: "/api/proposals/barter-swap", button: "Barter offer bhejein", fields: [text("targetListingId", "Target listing ID"), text("barterOfferedListingId", "Your offered listing ID"), num("requestedCartons", "Requested cartons")] },
  }),
  feature("seller-respond", "Seller Response", "Proposal accept, reject ya counter", "deals", "SR", {
    action: { method: "PUT", path: "/api/proposals/{proposalId}/respond", button: "Response bhejein", fields: [id("proposalId", "Proposal ID"), text("action", "Action", "Accepted / Rejected / Counter"), num("counterCashAmount", "Counter cash PKR")] },
  }),
  feature("buyer-counter", "Counter Response", "Counter offer accept ya reject", "deals", "CR", {
    action: { method: "PUT", path: "/api/proposals/{proposalId}/counter-respond", button: "Counter response bhejein", fields: [id("proposalId", "Proposal ID"), text("action", "Action", "Accepted / Rejected")] },
  }),
  feature("withdraw-deal", "Withdraw Proposal", "Apni offer wapas lein", "deals", "WD", {
    action: { method: "PUT", path: "/api/proposals/{proposalId}/withdraw", button: "Withdraw karein", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("safe-chat", "Safe Chat", "Proposal chat messages", "deals", "CH", {
    load: { method: "GET", path: "/api/encrypted-chat/{proposalId}/chat", fields: [id("proposalId", "Proposal ID")] },
    action: { method: "POST", path: "/api/encrypted-chat/{proposalId}/chat", button: "Message bhejein", fields: [id("proposalId", "Proposal ID"), text("messageText", "Message")] },
  }),
  feature("gatepass", "Gate-Pass Handover", "OTP pickup opens from a proposal", "deals", "GP", {
    load: { method: "GET", path: "/api/gatepass/{proposalId}", fields: [id("proposalId", "Proposal ID")] },
    action: { method: "POST", path: "/api/gatepass/{proposalId}/verify-otp", button: "OTP verify karein", fields: [id("proposalId", "Proposal ID"), text("buyerOtp", "Buyer OTP"), text("sellerBarterOtp", "Seller barter OTP"), text("buyerInspectedGoods", "Buyer ne maal dekha? true likhein"), text("cashPaidInPerson", "Cash spot par diya? true likhein"), text("barterExchangeConfirmed", "Barter confirm? true likhein")] },
  }),
  feature("spot-defect", "Spot Defect", "Defect report aur refund claim", "deals", "SD", {
    action: { method: "POST", path: "/api/gatepass/{proposalId}/spot-reject", button: "Defect report karein", fields: [id("proposalId", "Proposal ID"), text("rejectionReason", "Rejection reason"), text("defectProofImage", "Proof image URL")] },
  }),
  feature("spot-chhoot", "Spot Chhoot", "Damage discount request/approve", "deals", "SC", {
    action: { method: "POST", path: "/api/spot-chhoot/request/{proposalId}", button: "Chhoot request karein", fields: [id("proposalId", "Proposal ID"), num("damagedCartonsCount", "Damaged cartons"), num("requestedChhootPKR", "Requested chhoot PKR")] },
  }),
  feature("partial-pickup", "Partial Pickup", "Carton pickup trips record karein", "deals", "PP", {
    load: { method: "GET", path: "/api/partial-pickup/trips/{proposalId}", fields: [id("proposalId", "Proposal ID")] },
    action: { method: "POST", path: "/api/partial-pickup/record-trip/{proposalId}", button: "Trip record karein", fields: [id("proposalId", "Proposal ID"), num("cartonsPickedInThisTrip", "Picked cartons"), text("vehicleNote", "Vehicle / Driver note", "Suzuki KHI-1234")] },
  }),
  feature("transit-takaful", "Transit Takaful", "Shipment cover activate karein", "deals", "TT", {
    action: { method: "POST", path: "/api/transit-takaful/activate/{proposalId}", button: "Takaful activate karein", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("pickup-window", "Pickup Window", "Bazaar pickup time set karein", "deals", "PW", {
    action: { method: "POST", path: "/api/bazaar-pickup-window/configure/{proposalId}", button: "Window save karein", fields: [id("proposalId", "Proposal ID"), text("bazaarZone", "Bazaar zone", "Jodia_Bazaar_Karachi"), text("allowedPickupSlot", "Pickup slot", "Morning_Suzuki_7AM_To_11AM")] },
  }),
  feature("tax-certificate", "Tax Certificate", "Liquidation certificate dekhein", "deals", "TX", {
    load: { method: "GET", path: "/api/tax-certificate/{proposalId}/liquidation-certificate", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("rate-deal", "Rate Deal", "Completed deal rating dein", "deals", "RT", {
    action: { method: "POST", path: "/api/rating-credit-score/{proposalId}/rate", button: "Rating bhejein", fields: [id("proposalId", "Proposal ID"), num("stars", "Stars", "5"), text("reviewNote", "Review note")] },
  }),

  feature("wallet-ledger", "Wallet & Ledger", "Top-up, unlock deals, Pro plan", "wallet", "WL", {
    load: { method: "GET", path: "/api/wallet/my-ledger" },
  }),
  feature("wallet-topup", "Wallet Top-Up", "JazzCash/Raast receipt bhejein", "wallet", "TU", {
    action: { method: "POST", path: "/api/wallet/topup", button: "Top-up bhejein", fields: [num("amount", "Amount PKR"), text("paymentMethod", "Payment method", "JazzCash_Raast_Receipt"), text("receiptProofImage", "Receipt image URL")] },
  }),
  feature("pro-plan", "Pro Plan", "Pro wholesaler plan activate karein", "wallet", "PRO", {
    action: { method: "POST", path: "/api/wallet/subscribe-pro", button: "Pro subscribe karein", fields: [] },
  }),
  feature("unlock-deal", "Unlock Deal", "Deal contacts unlock karein", "wallet", "UD", {
    action: { method: "POST", path: "/api/wallet/unlock-deal/{proposalId}", button: "Visit gate-pass lein", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("credit-score", "Credit Score", "Shop credit & stock health", "wallet", "CS", {
    load: { method: "GET", path: "/api/rating-credit-score/dashboard/credit-score" },
  }),
  feature("murabaha", "Murabaha Credit", "Deal finance karein", "wallet", "MU", {
    action: { method: "POST", path: "/api/murabaha-credit/finance-deal/{proposalId}", button: "Murabaha finance karein", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("erp-scanner", "ERP Scanner", "Store inventory health scan", "wallet", "ERP", {
    action: { method: "POST", path: "/api/erp-scanner/analyze", button: "ERP scan karein", fields: [{ key: "erpItems", label: "Items lines: SKU, quantity, expiry", placeholder: "SKU-1, 10, 2027-01-19", multiline: true, transform: "erpItems" }] },
  }),

  feature("seasonal-mela", "Seasonal Mela", "Ramzan/Eid clearance events", "mandi", "SM", {
    load: { method: "GET", path: "/api/seasonal-mela/feed", fields: [query("seasonType", "Season type", "Ramzan_Eid_Bachat_Mela")] },
    action: { method: "POST", path: "/api/seasonal-mela/enroll/{listingId}", button: "Mela enroll karein", fields: [id("listingId", "Listing ID"), text("seasonType", "Season type", "Ramzan_Eid_Bachat_Mela"), num("extraMelaDiscountPercent", "Extra mela discount %", "10")] },
  }),
  feature("bonus-schemes", "Bonus Schemes", "10+1 carton schemes", "mandi", "BN", {
    load: { method: "GET", path: "/api/bonus-scheme/feed" },
    action: { method: "POST", path: "/api/bonus-scheme/attach/{listingId}", button: "Scheme attach karein", fields: [id("listingId", "Listing ID"), num("buyCartonsQty", "Buy cartons qty", "10"), num("freeBonusCartonsQty", "Free bonus cartons", "1"), num("extraCashRebatePKR", "Extra cash rebate PKR", "0")] },
  }),
  feature("godam-pallets", "Godam Pallets", "Mixed clearance pallets", "mandi", "GP", {
    load: { method: "GET", path: "/api/godam-safai-pallets/feed" },
    action: { method: "POST", path: "/api/godam-safai-pallets/create/{listingId}", button: "Pallet banayein", fields: [id("listingId", "Listing ID"), text("palletTitle", "Pallet title"), num("flatGodamSafaiPricePKR", "Flat pallet price PKR")] },
  }),
  feature("cold-chain", "Cold-Chain Vault", "Chiller-verified lots", "mandi", "CC", {
    load: { method: "GET", path: "/api/cold-chain-vault/feed" },
    action: { method: "POST", path: "/api/cold-chain-vault/certify/{listingId}", button: "Cold-chain certify karein", fields: [id("listingId", "Listing ID"), num("currentRecordedTempCelsius", "Temperature C", "4"), text("storageZoneType", "Storage zone", "Chiller_2C_To_8C")] },
  }),
  feature("port-export", "Port & Export", "Containers & export leftovers", "mandi", "PE", {
    load: { method: "GET", path: "/api/port-containers/feed" },
    action: { method: "POST", path: "/api/port-containers/register/{listingId}", button: "Container register karein", fields: [id("listingId", "Listing ID"), text("customsGdReferenceNo", "Customs GD / Container ref", "GD-KHI-2026-991"), text("portTerminalName", "Port terminal", "Karachi_Port_Kemari")] },
  }),
  feature("export-leftovers", "Export Leftovers", "Export leftover lots tag karein", "mandi", "EX", {
    load: { method: "GET", path: "/api/export-leftovers/feed" },
    action: { method: "POST", path: "/api/export-leftovers/tag/{listingId}", button: "Export tag karein", fields: [id("listingId", "Listing ID"), text("industrialZone", "Industrial zone", "Karachi_SITE_Area"), text("surplusClassification", "Surplus type", "Fresh_Export_Overrun_A_Grade")] },
  }),
  feature("standing-supply", "Standing Supply", "Regular supply contracts", "mandi", "SS", {
    load: { method: "GET", path: "/api/standing-supply/my-contracts" },
    action: { method: "POST", path: "/api/standing-supply/create", button: "Contract banayein", fields: [text("category", "Category", "Grocery_FMCG"), num("monthlyCartonsCommitment", "Monthly cartons", "50"), num("monthlyBudgetPKR", "Monthly budget PKR", "100000"), num("minRequiredDiscountPercent", "Min discount %", "35")] },
  }),
  feature("damp-stalls", "Damp & Weekly Stalls", "Flash deals & bazar stalls", "mandi", "DW", {
    load: { method: "GET", path: "/api/outer-box-damp/feed" },
    action: { method: "POST", path: "/api/outer-box-damp/register/{listingId}", button: "Damp deal register karein", fields: [id("listingId", "Listing ID"), text("innerProductPackagingType", "Inner packaging", "Sealed_Plastic_Bottles_Jars"), num("emergencyEvacuationHours", "Evacuation hours", "24")] },
  }),
  feature("weekly-stalls", "Weekly Bazar Stalls", "Weekly stall enroll karein", "mandi", "WB", {
    load: { method: "GET", path: "/api/weekly-bazar-stalls/feed" },
    action: { method: "POST", path: "/api/weekly-bazar-stalls/enroll/{listingId}", button: "Stall enroll karein", fields: [id("listingId", "Listing ID"), text("targetBazarType", "Bazar type", "Jumma_Itwar_Bachat_Bazar"), num("microPackPricePKR", "Micro pack price PKR", "8500")] },
  }),
  feature("badges-samples", "Badges & Samples", "DRAP/halal badges, samples, replacements", "mandi", "BG", {
    action: { method: "POST", path: "/api/drap-halal-badge/submit/{listingId}", button: "Badge submit karein", fields: [id("listingId", "Listing ID"), text("complianceAuthority", "Authority", "DRAP"), text("registrationOrInvoiceNumber", "Registration/invoice no"), text("manufacturerOrDistributorName", "Manufacturer/distributor")] },
  }),
  feature("company-replacement", "Company Replacement", "Replacement note issue karein", "mandi", "CR", {
    action: { method: "POST", path: "/api/company-replacement/issue/{listingId}", button: "Replacement issue karein", fields: [id("listingId", "Listing ID"), text("companyBrandName", "Company brand name", "Official Distributor Brand"), num("unsoldReturnGuaranteePercent", "Return guarantee %", "50")] },
  }),
  feature("sample-trial", "Sample Trial", "Sample carton order karein", "mandi", "ST", {
    action: { method: "POST", path: "/api/sample-trial/order-sample/{listingId}", button: "Sample order karein", fields: [id("listingId", "Listing ID"), num("sampleCartonsQty", "Sample cartons qty", "1")] },
  }),
  feature("booker-vouch-esg", "Booker, Vouch & ESG", "Commissions, trust vouches, carbon ledger", "mandi", "BV", {
    load: { method: "GET", path: "/api/carbon-credits/ledger" },
    action: { method: "POST", path: "/api/mandi-booker/tag-listing/{listingId}", button: "Booker tag karein", fields: [id("listingId", "Listing ID"), text("mandiArea", "Mandi area", "Jodia Bazaar"), text("bookerPhone", "Booker phone")] },
  }),
  feature("booker-earnings", "Booker Earnings", "Commission earnings dekhein", "mandi", "BE", {
    load: { method: "GET", path: "/api/mandi-booker/earnings", fields: [query("bookerPhone", "Booker phone")] },
    action: { method: "POST", path: "/api/mandi-booker/claim-commission/{proposalId}", button: "Commission claim karein", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("zimanat-vouch", "Zimanat Vouch", "Shop trust vouch dein/dekhein", "mandi", "ZV", {
    load: { method: "GET", path: "/api/mandi-zimanat/shop/{shopId}", fields: [id("shopId", "Shop ID")] },
    action: { method: "POST", path: "/api/mandi-zimanat/vouch/{endorsedShopId}", button: "Vouch dein", fields: [id("endorsedShopId", "Endorsed shop ID"), text("bazaarName", "Bazaar name", "Jodia Bazaar"), text("zimanatNote", "Zimanat note")] },
  }),

  feature("vip-sniper", "VIP & Sniper Bot", "Early access & auto-buy rules", "ai", "VIP", {
    load: { method: "GET", path: "/api/vip-subscriptions/early-access-feed" },
    action: { method: "POST", path: "/api/vip-subscriptions/subscribe", button: "VIP subscribe karein", fields: [text("planTier", "Plan tier", "Silver_Pro_3K")] },
  }),
  feature("sniper-rules", "Sniper Rules", "Auto-buy rules set karein", "ai", "SN", {
    load: { method: "GET", path: "/api/sniper-bot/my-rules" },
    action: { method: "POST", path: "/api/sniper-bot/configure", button: "Sniper rule save karein", fields: [text("category", "Category", "Grocery_FMCG"), num("maxBudgetPKR", "Max budget PKR"), num("minDiscountPercent", "Min discount %", "40")] },
  }),
  feature("ai-price", "AI Price", "Fair clearance price predict karein", "ai", "AI", {
    action: { method: "POST", path: "/api/ai-pricing-match/predict-price", button: "Price predict karein", fields: [text("category", "Category", "Grocery_FMCG"), text("stockType", "Stock type", "Near_Expiry"), num("originalWholesaleValue", "Wholesale value"), text("expiryDate", "Expiry date", "YYYY-MM-DD"), text("conditionGrade", "Condition grade", "Grade_A_Sealed")] },
  }),
  feature("ai-recommendations", "AI Recommendations", "Buyer/barter recommendations", "ai", "AR", {
    load: { method: "GET", path: "/api/ai-pricing-match/{listingId}/ai-recommendations", fields: [id("listingId", "Listing ID")] },
  }),
  feature("barter-ring", "Barter Ring", "3-way barter matches", "ai", "BR", {
    load: { method: "GET", path: "/api/smart-barter/{listingId}/triangular-barter", fields: [id("listingId", "Listing ID")] },
  }),
  feature("factory-outlet", "Factory Outlet & QR", "Factory lots aur batch recall", "ai", "FO", {
    load: { method: "GET", path: "/api/brand-factory-outlet/corporate-factory/feed" },
    action: { method: "POST", path: "/api/brand-factory-outlet/brand-recall/execute", button: "Batch recall karein", fields: [text("batchNumber", "Batch number"), num("buyBackPercentageOfOriginal", "Buyback % of original", "80")] },
  }),

  feature("admin-analytics", "Admin Analytics", "Platform revenue aur overview", "admin", "AA", { adminOnly: true, load: { method: "GET", path: "/api/admin/analytics" } }),
  feature("investor-report", "Investor Report", "GMV & audit overview", "admin", "IR", { adminOnly: true, load: { method: "GET", path: "/api/investor/investor-report" } }),
  feature("kyc-control", "KYC Control", "Shop & drug-license approvals", "admin", "KYC", {
    adminOnly: true,
    load: { method: "GET", path: "/api/admin/kyc", fields: [query("status", "Status", "Pending")] },
    action: { method: "PUT", path: "/api/admin/kyc/{userId}", button: "KYC update karein", fields: [id("userId", "User ID"), text("kycStatus", "KYC status", "Approved"), text("role", "Role", "verified_shopkeeper"), text("hasDrugLicense", "Drug license true/false", "false")] },
  }),
  feature("admin-topups", "Top-Ups & Disputes", "Receipts & fraud disputes", "admin", "TD", {
    adminOnly: true,
    load: { method: "GET", path: "/api/wallet/admin/pending-topups" },
    action: { method: "PUT", path: "/api/wallet/admin/topup/{transactionId}", button: "Top-up review karein", fields: [id("transactionId", "Transaction ID"), text("status", "Status", "Approved_Completed")] },
  }),
  feature("admin-disputes", "Disputes", "Fraud dispute resolve karein", "admin", "DP", {
    adminOnly: true,
    load: { method: "GET", path: "/api/admin/disputes" },
    action: { method: "PUT", path: "/api/admin/disputes/{proposalId}/resolve", button: "Dispute resolve karein", fields: [id("proposalId", "Proposal ID"), text("decision", "Decision", "Uphold_Buyer_Claim")] },
  }),
  feature("system-arbitrage", "System & Arbitrage", "Radar & server health", "admin", "SYS", { adminOnly: true, load: { method: "GET", path: "/api/system/telemetry" } }),
  feature("arbitrage-radar", "Arbitrage Radar", "City price opportunities", "admin", "ARB", { adminOnly: true, load: { method: "GET", path: "/api/arbitrage-radar/opportunities" } }),

  feature("push-notifications", "Push Notifications", "New lot, bid, price drop aur deal alerts", "account", "PN", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/notifications" },
    action: { method: "PUT", path: "/api/engagement/notifications/read-all", button: "Sab read karein", fields: [] },
  }),
  feature("smart-alerts", "Smart Alerts", "Category/city save karein, matching lot par alert", "account", "SA", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/smart-alerts" },
    action: { method: "POST", path: "/api/engagement/smart-alerts", button: "Alert save karein", fields: [text("title", "Alert title", "Meri Smart Alert"), text("category", "Category"), text("city", "City"), text("area", "Area"), text("keyword", "Keyword"), num("maxPricePKR", "Max price PKR"), num("minDiscountPercent", "Min discount %")] },
  }),
  feature("deal-tracking", "Live Deal Tracking", "Proposal se gate-pass tak timeline", "deals", "DT", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/deal-tracking/{proposalId}", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("trust-profile", "Trust Profile", "Verified badge, ratings, reviews aur completed deals", "account", "TP", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/trust-profile/{userId}", fields: [id("userId", "Shop user ID")] },
  }),
  feature("seller-analytics", "Seller Analytics", "Views, bids, conversion aur munafa report", "sell", "AN", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/seller-analytics" },
  }),
  feature("nearby-lots", "Map Nearby Lots", "City/area ke qareeb lots", "marketplace", "MAP", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/nearby-lots", fields: [query("city", "City"), query("area", "Area"), query("category", "Category")] },
  }),
  feature("referral-rewards", "Referral Rewards", "Dost/shop invite par points", "wallet", "RR", { screen: "EngagementHub",
    load: { method: "GET", path: "/api/engagement/referrals/my" },
    action: { method: "POST", path: "/api/engagement/referrals/apply", button: "Code apply karein", fields: [text("referralCode", "Referral code")] },
  }),
  feature("language-switch", "Urdu / English", "App language switch karein", "account", "LANG", { screen: "Language" }),

  feature("web-trader-dashboard", "Trader Dashboard", "Web dashboard ki mobile copy", "sell", "TD", { screen: "TraderDashboard" }),
  feature("web-mandi-hub", "Mandi Hub", "Web Mandi Hub ki mobile copy", "mandi", "MH", { screen: "MandiHub" }),
  feature("web-port-export-badges", "Port, Export & Badges", "Web port/export hub ki mobile copy", "mandi", "PE", { screen: "PortExportBadges" }),
  feature("web-ai-vip-factory", "AI, VIP & Factory", "Web AI enterprise hub ki mobile copy", "ai", "AI", { screen: "AiVipFactory" }),
  feature("web-engagement-hub", "Engagement Hub", "Web engagement hub ki mobile copy", "account", "EH", { screen: "EngagementHub" }),
  feature("web-admin-investor", "Admin & Investor", "Web admin hub ki mobile copy", "admin", "AD", { screen: "AdminInvestor" }),

  feature("pallet-manifest", "Pallet Manifest", "Pallet items, quantity aur condition", "marketplace", "PM", { screen: "BigFeatures" }),
  feature("auto-bid", "Auto-Bid", "Max bid set karein, system bid lagaye", "marketplace", "AB", { screen: "BigFeatures" }),
  feature("freight-quote", "Freight Quote", "Transport + loading estimate", "mandi", "FQ", { screen: "BigFeatures" }),
  feature("brand-storefronts", "Brand Storefronts", "Factory/brand shop pages", "marketplace", "BS", { screen: "BigFeatures" }),
  feature("follow-shop", "Follow Shop", "Followed shops ke new lots", "account", "FS", { screen: "BigFeatures" }),

  feature("auction-calendar", "Auction Calendar", "Ending soon aur upcoming auctions", "marketplace", "AC", { screen: "BigFeatures" }),
  feature("rfq-quotes", "RFQ Quotes", "Buyer demand par seller quotes", "deals", "RFQ", { screen: "BigFeatures" }),
  feature("lot-reels", "Lot Reels/Stories", "Short photo/video lot posts", "marketplace", "LR", { screen: "BigFeatures" }),
  feature("live-selling", "Live Selling", "Seller live sessions", "marketplace", "LS", { screen: "BigFeatures" }),
  feature("saved-lots-share", "Saved Lots & Share", "Save karein, WhatsApp share karein", "account", "SS", { screen: "BigFeatures" }),
  feature("ai-deal-agent", "AI Deal Agent", "Paid digital munshi: daily plan, price aur negotiation", "ai", "AI", {
    load: { method: "GET", path: "/api/ai-deal-agent/daily-plan" },
    action: { method: "POST", path: "/api/ai-deal-agent/ask", button: "AI se poochein", fields: [text("question", "Sawal", "Near-expiry lot jaldi kaise bechoon?")] },
  }),

  feature("profile", "My Profile", "Role, Gmail aur KYC status", "account", "ME", { load: { method: "GET", path: "/api/auth/me" } }),
  feature("mobile-bootstrap", "Mobile Home Data", "Gate passes, alerts aur top deals", "account", "MB", { load: { method: "GET", path: "/api/mobile-app/bootstrap" } }),
  feature("qr-scan", "QR Scanner", "Gate-pass ya batch code verify", "account", "QR", {
    action: { method: "POST", path: "/api/mobile-app/scan-qr-barcode", button: "Code verify karein", fields: [text("scannedCode", "Scanned code", "SG-GP-...")] },
  }),
  feature("device-register", "Device Register", "Mobile device/push token register", "account", "DV", {
    action: { method: "POST", path: "/api/mobile-app/register-device", button: "Device register karein", fields: [text("platform", "Platform", "android"), text("appVersion", "App version", "1.0.0"), text("deviceModel", "Device model", "React_Native_Mobile")] },
  }),
  feature("server-health", "Server Health", "Backend health check", "account", "HL", { load: { method: "GET", path: "/health" } }),
  feature("verified-inspection", "Verified Inspection", "Photo, expiry, condition aur quantity verified badge", "sell", "VI", {
    action: { method: "POST", path: "/api/pro-features/inspections/{listingId}", button: "Inspection save karein", fields: [id("listingId", "Listing ID"), num("observedCartons", "Observed cartons"), text("notes", "Notes")] },
  }),
  feature("bulk-import", "Bulk Import", "CSV se bohat saare lots add karein", "sell", "BI", {
    action: { method: "POST", path: "/api/pro-features/bulk-import", button: "CSV import karein", fields: [text("csvText", "CSV text", "title,category,totalCartons,askingClearancePrice")] },
  }),
  feature("barcode-stock-scan", "Barcode Stock Scan", "Camera/manual barcode se stock in/out", "sell", "BC", {
    load: { method: "GET", path: "/api/pro-features/barcode/events" },
    action: { method: "POST", path: "/api/pro-features/barcode/scan", button: "Stock update karein", fields: [text("barcodeCode", "Barcode code"), text("movementType", "Movement", "Stock_Out"), num("cartons", "Cartons")] },
  }),
  feature("seller-crm", "Seller CRM", "Repeat buyers aur follow-up reminders", "deals", "CRM", {
    load: { method: "GET", path: "/api/pro-features/crm" },
    action: { method: "POST", path: "/api/pro-features/crm/contacts", button: "Contact save karein", fields: [text("buyerName", "Buyer name"), text("buyerPhone", "Buyer phone"), text("followUpNote", "Follow-up note")] },
  }),
  feature("promoted-lots", "Promoted Lots", "Paid seller lot upar show karein", "marketplace", "PL", {
    load: { method: "GET", path: "/api/pro-features/promoted-lots" },
    action: { method: "POST", path: "/api/pro-features/promoted-lots/{listingId}", button: "Lot promote karein", fields: [id("listingId", "Listing ID"), num("days", "Days")] },
  }),
  feature("multi-branch-staff", "Multi-Branch Staff", "Branches aur staff roles manage karein", "account", "MB", {
    load: { method: "GET", path: "/api/pro-features/branches" },
    action: { method: "POST", path: "/api/pro-features/branches", button: "Branch save karein", fields: [text("branchName", "Branch name"), text("city", "City"), text("area", "Area")] },
  }),
  feature("digital-challan", "Digital Challan", "Deal challan aur commission receipt", "deals", "DC", {
    load: { method: "GET", path: "/api/pro-features/challans" },
    action: { method: "POST", path: "/api/pro-features/challans/{proposalId}", button: "Challan banayein", fields: [id("proposalId", "Proposal ID")] },
  }),
  feature("ai-demand-forecast", "AI Demand Forecast", "Category demand trend aur score", "ai", "DF", {
    load: { method: "GET", path: "/api/pro-features/demand-forecast" },
  }),
  feature("ai-agent-suite", "AI Agent Suite", "Market investigator, expiry rescue, buyer hunter aur price war agents", "ai", "AS", {
    load: { method: "GET", path: "/api/ai-agents/suite" },
    action: { method: "POST", path: "/api/ai-agents/run/{agentId}", button: "Agent chalain", fields: [text("agentId", "Agent ID", "market-investigator"), text("question", "Sawal")] },
  }),
  feature("market-investigator-agent", "Market Investigator", "B-Stock style demand aur price gap investigation", "ai", "MI", {
    action: { method: "POST", path: "/api/ai-agents/run/market-investigator", button: "Market investigate karein", fields: [text("question", "Sawal")] },
  }),
  feature("expiry-rescue-agent", "Expiry Rescue Agent", "Near-expiry lots ka rescue plan", "ai", "ER", {
    action: { method: "POST", path: "/api/ai-agents/run/expiry-rescue", button: "Rescue plan lein", fields: [text("question", "Sawal")] },
  }),
  feature("buyer-hunter-agent", "Buyer Hunter Agent", "Best buyer targets dhoondein", "ai", "BH", {
    action: { method: "POST", path: "/api/ai-agents/run/buyer-hunter", button: "Buyers dhoondein", fields: [text("question", "Sawal")] },
  }),
  feature("web-ai-deal-agent", "AI Deal Agent Hub", "Web AI Deal Agent aur Agent Suite", "ai", "AI", { screen: "AiDealAgent" }),
  feature("web-pro-features", "Pro Seller Tools", "Web Pro Features mobile copy", "sell", "PRO", { screen: "ProFeatures" }),
  feature("web-karachi-specials", "Karachi Specials", "Web Karachi & Mandi Specials", "logistics", "KS", { screen: "KarachiSpecials" }),
  feature("web-pakistan-local-mandi", "Pakistan Local Mandi", "Web Pakistan Local Mandi Hub", "logistics", "PM", { screen: "PakistanLocalMandi" }),
  feature("web-enterprise-saas", "Enterprise SaaS & AI", "Web Enterprise SaaS hub", "ai", "ES", { screen: "EnterpriseSaas" }),
  feature("gap-sale-modes", "Sale Modes & Brand Protection", "Fixed, offer, auction, barter priority aur city restriction", "ai", "GM", { endpoint: "/gap-features/overview" }),
  feature("gap-manifest-claim", "Manifest Claim", "Inspection par per-line claim", "deals", "MC", { endpoint: "/gap-features/manifest-claims", method: "POST", fields: [{ key: "listingId", label: "Listing ID" }, { key: "manifestLine", label: "Manifest line" }, { key: "expectedQuantity", label: "Expected qty", numeric: true }, { key: "observedQuantity", label: "Observed qty", numeric: true }] }),
  feature("gap-watchlist", "Buyer Watchlist", "Trusted, watch aur blocked buyers", "account", "BW", { endpoint: "/gap-features/watchlist", method: "POST", fields: [{ key: "targetName", label: "Buyer/shop name" }, { key: "reason", label: "Reason" }] }),
  feature("gap-donation", "Donation Routing", "Safe near-expiry stock discount/donation route", "logistics", "DN", { endpoint: "/gap-features/donation-routes", method: "POST", fields: [{ key: "listingId", label: "Listing ID" }, { key: "receiverName", label: "Receiver name" }, { key: "cartons", label: "Cartons", numeric: true }] }),
  feature("gap-photo-draft", "Photo Listing Draft", "Photo/barcode se listing draft", "sell", "PD", { endpoint: "/gap-features/photo-drafts", method: "POST", fields: [{ key: "barcodeCode", label: "Barcode" }, { key: "titleHint", label: "Title hint" }] }),
  feature("gap-net-terms", "Net Terms Eligibility", "Trust score se Murabaha/net terms check", "wallet", "NT", { endpoint: "/gap-features/net-terms" }),
  feature("gap-tools-pages", "Sale Modes & Trust", "Sale modes, claims, watchlist, donation, photo draft, net terms", "ai", "ST", { screen: "GapTools" }),
  feature("launch-readiness", "Launch Readiness", "Admin commission aur production checks", "admin", "LR", { endpoint: "/gap-features/admin/launch-readiness" }),
];

export const getFeature = (id) => FEATURES.find((item) => item.id === id);
export const visibleFeatures = (user) => FEATURES.filter((item) => !item.adminOnly || user?.role === "admin");
