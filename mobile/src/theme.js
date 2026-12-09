export const colors = {
  emerald: "#047857",
  emeraldDark: "#065f46",
  emeraldLight: "#ecfdf5",
  amber: "#d97706",
  amberLight: "#fffbeb",
  ink: "#0f172a",
  muted: "#64748b",
  border: "#e2e8f0",
  surface: "#ffffff",
  bg: "#f8fafc",
  red: "#be123c",
  redLight: "#fff1f2",
  navy: "#06281f",
  blue: "#2563eb",
  blueLight: "#eff6ff",
  sky: "#0284c7",
  violet: "#7c3aed",
};

export const layout = {
  screenPadding: 16,
  content: { paddingBottom: 32 },
  cardRadius: 20,
  rowRadius: 18,
  heroRadius: 24,
  sectionGap: 18,
};

export const getResponsiveLayout = (width = 390) => {
  const small = width < 360;
  const large = width >= 768;
  return {
    screenPadding: small ? 12 : large ? 24 : 16,
    heroPadding: small ? 14 : large ? 24 : 18,
    heroTitleSize: small ? 24 : large ? 34 : 28,
    heroTextSize: small ? 12 : 13,
    cardPadding: small ? 12 : large ? 20 : 16,
    rowPadding: small ? 11 : 14,
    iconSize: small ? 38 : 44,
    buttonHeight: small ? 46 : 50,
    statBasis: small ? "100%" : large ? "23%" : "47%",
    statMinWidth: small ? 120 : large ? 160 : 140,
    contentMaxWidth: large ? 980 : undefined,
  };
};

export const money = (value) => `PKR ${Number(value || 0).toLocaleString()}`;

export const roleLabel = (role) => {
  const labels = {
    admin: "Admin",
    verified_shopkeeper: "Shopkeeper",
    pending_user: "Pending KYC",
    pending_kyc: "Pending KYC",
    bulk_liquidator: "Bulk Liquidator",
    wholesaler_liquidator: "Wholesaler",
    corporate_brand_factory: "Factory / Brand",
  };
  return labels[role] || "StockGo User";
};
