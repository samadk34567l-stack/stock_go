import React from "react";
import { SgIcon, StockGoBrandLogo } from "./SgIcons";
import "./TopBar.css";
import { useLanguage } from "../i18n";

export default function TopBar({
  user,
  globalSearch,
  onGlobalSearchChange,
  onNavigateRoute,
  onLogout,
}) {
  const isAdmin = user?.role === "admin";
  const { language, setLanguage, t } = useLanguage();
  const roleLabels = {
    admin: "Admin",
    verified_shopkeeper: "Shopkeeper",
    pending_kyc: "Pending KYC",
    wholesaler_liquidator: "Wholesaler",
    corporate_brand_factory: "Factory / Brand",
    };
  const roleLabel = roleLabels[user?.role] || "StockGo User";
  const identityEmail = user?.email || "Email not added";
  const identitySource = user?.ownerName || user?.shopName || identityEmail || "S";
  const initials = identitySource
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "S";

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onNavigateRoute) onNavigateRoute(isAdmin ? "/admin-investor" : "/marketplace");
  };

  return (
    <header className="sg-topbar">
      <div className="sg-topbar-brand">
        <StockGoBrandLogo size={36} />
        <strong>StockGo</strong>
      </div>

      <form
        className="sg-topbar-search"
        role="search"
        aria-label={isAdmin ? "Search admin records" : "Search StockGo lots"}
        onSubmit={handleSearchSubmit}
      >
        <SgIcon name="search" size={17} />
        <label htmlFor="sg-top-search" className="sg-sr-only">
          {isAdmin ? "Search shops, receipts or disputes" : "Search lots, brands, batches or mandis"}
        </label>
        <input
          id="sg-top-search"
          type="search"
          value={globalSearch || ""}
          onChange={(e) => onGlobalSearchChange && onGlobalSearchChange(e.target.value)}
          placeholder={isAdmin ? "Shop, phone, receipt ya dispute search karein" : t("searchPlaceholder")}
        />
      </form>

      <div className="sg-topbar-identity" aria-label={`${roleLabel} account ${identityEmail}`}>
        <span className="sg-topbar-avatar" aria-hidden="true">{initials}</span>
        <span className="sg-topbar-identity-text">
          <strong>{roleLabel}</strong>
          <small>{identityEmail}</small>
        </span>
      </div>

      <div className="sg-topbar-actions">
        <button type="button" className="sg-topbar-account" onClick={() => setLanguage(language === "en" ? "ur" : "en")} aria-label="Switch language">
          <span>{language === "en" ? "UR" : "EN"}</span>
        </button>
        <button type="button" className="sg-topbar-account" onClick={() => onNavigateRoute && onNavigateRoute("/engagement?tab=notifications")} aria-label="Open notifications">
          <SgIcon name="bell" size={15} />
          <span>{t("alerts")}</span>
        </button>
        <button
          type="button"
          className="sg-topbar-account"
          onClick={() => onNavigateRoute && onNavigateRoute(isAdmin ? "/admin-investor" : "/auth")}
        >
          <SgIcon name={isAdmin ? "shield" : "user"} size={15} />
          <span>{isAdmin ? t("admin") : t("account")}</span>
        </button>
        <button type="button" className="sg-topbar-logout" onClick={() => onLogout && onLogout()}>
          {t("logout")}
        </button>
      </div>
    </header>
  );
}
