const toFiniteNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

exports.maskPartyForProposal = (party, contactsUnlocked) => {
  try {
    if (!party) return null;
    if (contactsUnlocked) {
      const phoneDigits = String(party.phone || "").replace(/[^0-9]/g, "");
      return {
        id: party._id,
        ownerName: party.ownerName,
        shopName: party.shopName,
        phone: party.phone,
        whatsappLink: phoneDigits ? `https://wa.me/${phoneDigits}` : "",
        city: party.city,
        area: party.area,
        fullAddress: party.fullAddress,
      };
    }
    const category = party.shopCategory || "B2B";
    const location = [party.area, party.city].filter(Boolean).join(", ");
    return {
      maskedTitle: location ? `Verified ${category} Shop • ${location}` : `Verified ${category} Shop`,
      city: party.city,
      area: party.area,
      completedDealsCount: party.completedDealsCount || 0,
      contactNotice: "Phone, WhatsApp & Exact Shop Address deal accept hone ke baad visit gate-pass se khulenge; product cash buyer seller ke paas ja kar maal dekh kar dega",
    };
  } catch (error) {
    return null;
  }
};

exports.calculateProportionalPricing = (listing, requestedCartons) => {
  try {
    if (!listing) return { proportionalOriginalValue: 0, proportionalAskingPrice: 0, proportionalFloorPrice: 0 };
    const totalCartons = Math.max(1, toFiniteNumber(listing.totalCartons, 1));
    const cartons = Math.min(totalCartons, Math.max(0, toFiniteNumber(requestedCartons, 0)));
    const ratio = cartons / totalCartons;
    const proportionalAskingPrice = Math.round(Math.max(0, toFiniteNumber(listing.askingClearancePrice)) * ratio);
    const proportionalFloorPrice = Math.round(proportionalAskingPrice * 0.8);
    const proportionalOriginalValue = Math.round(Math.max(0, toFiniteNumber(listing.originalWholesaleValue)) * ratio);
    return { proportionalOriginalValue, proportionalAskingPrice, proportionalFloorPrice };
  } catch (error) {
    return { proportionalOriginalValue: 0, proportionalAskingPrice: 0, proportionalFloorPrice: 0 };
  }
};

exports.calculateBarterDifference = (targetLotValue, buyerLotValue) => {
  try {
    const target = Math.round(toFiniteNumber(targetLotValue));
    const buyer = Math.round(toFiniteNumber(buyerLotValue));
    const diffCash = Math.round(target - buyer);
    let settlementDirection = "Equal_Zero_Cash";
    let summary = "Barabar ki Barter Deal (Zero Cash Top-Up)";

    if (diffCash > 0) {
      settlementDirection = "Buyer_Pays_TopUp";
      summary = `Buyer apna maal dega + PKR ${diffCash} Top-Up Cash Seller ko spot par dega`;
    } else if (diffCash < 0) {
      settlementDirection = "Seller_Pays_TopUp";
      summary = `Seller apna maal dega + PKR ${Math.abs(diffCash)} Top-Up Cash Buyer ko spot par dega`;
    }

    return { targetLotValue: target, buyerLotValue: buyer, barterCalculatedDiffCash: diffCash, settlementDirection, summary };
  } catch (error) {
    return { targetLotValue: 0, buyerLotValue: 0, barterCalculatedDiffCash: 0, settlementDirection: "Equal_Zero_Cash", summary: "" };
  }
};

exports.calculateCommissionPreview = (dealValue, seller = {}, buyer = {}) => {
  try {
    const safeDealValue = Math.max(0, toFiniteNumber(dealValue, 0));
    const baseOnePercent = Math.round(safeDealValue * 0.01);
    return {
      dealValue: safeDealValue,
      baseOnePercent,
      sellerFee: baseOnePercent,
      buyerFee: baseOnePercent,
      platformCommissionTotal: baseOnePercent * 2,
      commissionModel: "Cash_In_Person_After_Inspection_1Percent_Seller_1Percent_Buyer",
      sellerDiscountReason: "Fixed 1% Seller Commission (wallet se handover par)",
      buyerDiscountReason: "Fixed 1% Buyer Commission (wallet se handover par)",
      productPaymentNote: "Seller ko product ke paisay web se nahi milenge. Buyer seller ke paas ja kar maal dekhe ga, phir cash payment kare ga. Wallet se sirf 1% seller aur 1% buyer commission katega.",
    };
  } catch (error) {
    return { dealValue: 0, baseOnePercent: 0, sellerFee: 0, buyerFee: 0, platformCommissionTotal: 0 };
  }
};
