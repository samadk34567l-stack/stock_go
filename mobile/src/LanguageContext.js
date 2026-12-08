import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const translations = {
  en: {
    home: "Home",
    market: "Market",
    deals: "Deals",
    wallet: "Wallet",
    more: "More",
    workAreas: "Work Areas",
    quickActions: "Quick actions",
    language: "Language",
    notifications: "Notifications",
    nearby: "Nearby Lots",
    trust: "Trust Profile",
  },
  ur: {
    home: "Home",
    market: "Market",
    deals: "Deals",
    wallet: "Wallet",
    more: "More",
    workAreas: "Work Areas",
    quickActions: "Quick actions",
    language: "Zaban",
    notifications: "Notifications",
    nearby: "Qareebi Lots",
    trust: "Trust Profile",
  },
};

const LanguageContext = createContext({ language: "en", setLanguage: () => {}, t: (key) => key });

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState("en");

  useEffect(() => {
    AsyncStorage.getItem("stockgo_language").then((saved) => {
      if (saved) setLanguageState(saved);
    }).catch(() => {});
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage: async (next) => {
        setLanguageState(next);
        await AsyncStorage.setItem("stockgo_language", next);
      },
      t: (key) => translations[language]?.[key] || translations.en[key] || key,
    }),
    [language]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
