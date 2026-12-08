import React, { createContext, useContext, useMemo, useState } from "react";

const translations = {
  en: {
    account: "Account",
    admin: "Admin",
    alerts: "Alerts",
    analytics: "Seller Analytics",
    dealTracking: "Deal Tracking",
    engagement: "Engagement",
    helpAccount: "Help & Account",
    language: "Language",
    logout: "Logout",
    marketplace: "Marketplace",
    nearby: "Nearby Lots",
    notifications: "Notifications",
    referrals: "Referral Rewards",
    searchPlaceholder: "Search lot, brand, batch or mandi",
    smartAlerts: "Smart Alerts",
    systemOnline: "System online",
    trustProfile: "Trust Profile",
  },
  ur: {
    account: "Account",
    admin: "Admin",
    alerts: "Alerts",
    analytics: "Seller Analytics",
    dealTracking: "Deal Tracking",
    engagement: "Engagement",
    helpAccount: "Help & Account",
    language: "Zaban",
    logout: "Logout",
    marketplace: "Marketplace",
    nearby: "Qareebi Lots",
    notifications: "Notifications",
    referrals: "Referral Rewards",
    searchPlaceholder: "Lot, brand, batch ya mandi search karein",
    smartAlerts: "Smart Alerts",
    systemOnline: "System online hai",
    trustProfile: "Trust Profile",
  },
};

const LanguageContext = createContext({ language: "en", setLanguage: () => {}, t: (key) => key });

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem("stockgo_language") || "en");
  const value = useMemo(
    () => ({
      language,
      setLanguage: (next) => {
        setLanguageState(next);
        localStorage.setItem("stockgo_language", next);
      },
      t: (key) => translations[language]?.[key] || translations.en[key] || key,
    }),
    [language]
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
