const toFiniteNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

exports.calculateDaysUntilExpiry = (expiryDate) => {
  try {
    if (!expiryDate) return null;
    const today = new Date();
    const exp = new Date(expiryDate);
    if (Number.isNaN(exp.getTime())) return null;
    const diffTime = exp.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  } catch (error) {
    return null;
  }
};

exports.LEGAL_LOCK_DAYS = 15;

exports.isExpiryInsideLegalLock = (expiryDate) => {
  const daysLeft = exports.calculateDaysUntilExpiry(expiryDate);
  return daysLeft !== null && daysLeft < exports.LEGAL_LOCK_DAYS;
};

exports.evaluateStockUrgency = (stockType, expiryDate) => {
  try {
    if (!expiryDate) {
      return {
        isAllowed: true,
        daysLeft: null,
        urgencyBadge: "DeadStock_Blue",
        recommendedDiscountRange: "15% - 35% Off",
      };
    }

    const daysLeft = exports.calculateDaysUntilExpiry(expiryDate);
    if (daysLeft === null) {
      return {
        isAllowed: false,
        daysLeft: null,
        reason: "Expiry Date ka format ghalat hai (YYYY-MM-DD format use karein)!",
      };
    }
    // The 15-day legal lock applies to any stock that carries an expiry
    // date, including Dead_Stock lots with an expiry date attached.
    if (daysLeft < exports.LEGAL_LOCK_DAYS) {
      return {
        isAllowed: false,
        daysLeft,
        reason: `Qanooni Lock: Is stock ki expiry mein sirf ${daysLeft} din baqi hain. StockGo par kam az kam 15 din ki expiry hona zaroori hai!`,
      };
    }
    if (stockType === "Dead_Stock") {
      return {
        isAllowed: true,
        daysLeft,
        urgencyBadge: "DeadStock_Blue",
        recommendedDiscountRange: "15% - 35% Off",
      };
    }
    if (daysLeft <= 30) {
      return {
        isAllowed: true,
        daysLeft,
        urgencyBadge: "Critical_Red",
        recommendedDiscountRange: "50% - 70% Off",
      };
    }
    if (daysLeft <= 90) {
      return {
        isAllowed: true,
        daysLeft,
        urgencyBadge: "Urgent_Yellow",
        recommendedDiscountRange: "30% - 50% Off",
      };
    }

    return {
      isAllowed: true,
      daysLeft,
      urgencyBadge: "DeadStock_Blue",
      recommendedDiscountRange: "15% - 30% Off",
    };
  } catch (error) {
    return { isAllowed: false, daysLeft: null, reason: "Expiry check nahi ho saka, date dobara check karein!" };
  }
};

exports.calculateFairBidFloor = (askingPrice) => {
  try {
    const numericPrice = Math.max(0, toFiniteNumber(askingPrice, 0));
    return Math.round(numericPrice * 0.8);
  } catch (error) {
    return 0;
  }
};
