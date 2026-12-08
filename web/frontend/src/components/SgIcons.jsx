import React from "react";
import "./SgIcons.css";

export function StockGoBrandLogo({ size = 44 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="sg-brand-emblem-svg"
    >
      <defs>
        <linearGradient id="sgLogoPrimary" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="sgLogoAccent" x1="18" y1="18" x2="102" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="sgCubeTop" x1="35" y1="30" x2="85" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#ECFDF5" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="112" height="112" rx="28" fill="url(#sgLogoPrimary)" />
      <rect x="8" y="8" width="104" height="104" rx="24" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="2" />
      <path d="M23 56C23 36.1177 39.1177 20 59 20C72.45 20 84.18 27.38 90.35 38.3" stroke="url(#sgLogoAccent)" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M93.5 26.5L92.5 40.5L78.5 38.5" stroke="url(#sgLogoAccent)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M97 64C97 83.8823 80.8823 100 61 100C47.55 100 35.82 92.62 29.65 81.7" stroke="#A7F3D0" strokeWidth="5" strokeLinecap="round" />
      <path d="M26.5 93.5L27.5 79.5L41.5 81.5" stroke="#A7F3D0" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="60,30 86,43.5 60,57 34,43.5" fill="url(#sgCubeTop)" />
      <polygon points="54.5,32.8 65.5,32.8 65.5,54.2 54.5,54.2" fill="url(#sgLogoAccent)" />
      <polygon points="34,43.5 60,57 60,87 34,73.5" fill="#E2E8F0" />
      <polygon points="86,43.5 60,57 60,87 86,73.5" fill="#CBD5E1" />
      <path d="M67 74.5L79 68V54.5L67 61V74.5Z" fill="#047857" />
      <line x1="41.5" y1="55.5" x2="41.5" y2="66.5" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="46.5" y1="58" x2="46.5" y2="69" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="51.5" y1="60.5" x2="51.5" y2="71.5" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function SgIcon({ name = "box", size = 15, className = "" }) {
  const props = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: `sg-vector-icon ${className}`,
  };

  switch (name) {
    case "search":
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="7.5" />
          <path d="M20 20l-3.8-3.8" />
        </svg>
      );
    case "mic":
      return (
        <svg {...props}>
          <rect x="9" y="2" width="6" height="11" rx="3" />
          <path d="M5 10a7 7 0 0 0 14 0" />
          <line x1="12" y1="17" x2="12" y2="22" />
          <line x1="8" y1="22" x2="16" y2="22" />
        </svg>
      );
    case "qr":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3zM19 14h2v2M14 19h2v2M19 19h2v2" />
        </svg>
      );
    case "ticket":
      return (
        <svg {...props}>
          <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" />
          <path d="M13 6v12" strokeDasharray="2 2" />
        </svg>
      );
    case "clock":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "truck":
      return (
        <svg {...props}>
          <rect x="1" y="5" width="14" height="11" rx="1" />
          <path d="M15 9h4l3 3v4h-7V9z" />
          <circle cx="6" cy="18" r="2" />
          <circle cx="18" cy="18" r="2" />
        </svg>
      );
    case "camera":
      return (
        <svg {...props}>
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
      );
    case "mapPin":
      return (
        <svg {...props}>
          <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case "play":
      return (
        <svg {...props}>
          <polygon points="6,4 20,12 6,20" fill="currentColor" stroke="none" />
        </svg>
      );
    case "pause":
      return (
        <svg {...props}>
          <rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none" />
          <rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none" />
        </svg>
      );
    case "filter":
      return (
        <svg {...props}>
          <polygon points="22,3 2,3 10,12.5 10,19 14,21 14,12.5" />
        </svg>
      );
    case "chart":
      return (
        <svg {...props}>
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 3 3 5-6" />
        </svg>
      );
    case "award":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="6" />
          <path d="M8.5 13.5L7 22l5-3 5 3-1.5-8.5" />
        </svg>
      );
    case "download":
      return (
        <svg {...props}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      );
    case "message":
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "x":
      return (
        <svg {...props}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    case "store":
      return (
        <svg {...props}>
          <path d="M3 9l1.5-5h15L21 9" />
          <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
          <path d="M5 12v8h14v-8" />
          <path d="M9 20v-5h6v5" />
        </svg>
      );
    case "globe":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8" />
          <path d="M3.6 15h16.8" />
          <path d="M12 3a14 14 0 0 1 0 18" />
          <path d="M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "ship":
      return (
        <svg {...props}>
          <path d="M2 20a4 4 0 0 0 4-1 4 4 0 0 0 6 0 4 4 0 0 0 6 0 4 4 0 0 0 4 1" />
          <path d="M4 16l-1-5h18l-1 5" />
          <path d="M6 11V6h12v5" />
          <path d="M10 6V3h4v3" />
        </svg>
      );
    case "cpu":
      return (
        <svg {...props}>
          <rect x="5" y="5" width="14" height="14" rx="2" />
          <rect x="9" y="9" width="6" height="6" />
          <path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" />
        </svg>
      );
    case "gavel":
      return (
        <svg {...props}>
          <path d="M14 4l6 6-3 3-6-6 3-3z" />
          <path d="M11 7L3 15l3 3 8-8" />
          <path d="M2 21h10" />
        </svg>
      );
    case "megaphone":
      return (
        <svg {...props}>
          <path d="M3 11l15-6v14L3 13v-2z" />
          <path d="M7 14v5a2 2 0 0 0 2 2h1" />
        </svg>
      );
    case "handshake":
      return (
        <svg {...props}>
          <path d="M8 11l4 4 7-7" />
          <path d="M3 12l5-5 4 4" />
          <path d="M16 19l5-5-4-4" />
          <path d="M3 12l6 6h7" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M16 12h4" />
          <circle cx="16" cy="12" r="1" />
        </svg>
      );
    case "plus":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "warehouse":
      return (
        <svg {...props}>
          <path d="M3 21V8l9-5 9 5v13" />
          <path d="M7 21v-7h10v7" />
          <path d="M10 10h4" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 2l8 4v6c0 5.5-3.4 9.6-8 10-4.6-.4-8-4.5-8-10V6l8-4z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case "user":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" />
        </svg>
      );
    case "alert":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...props}>
          <path d="M21 12a9 9 0 0 0-15.4-6.4L3 8" />
          <path d="M3 3v5h5" />
          <path d="M3 12a9 9 0 0 0 15.4 6.4L21 16" />
          <path d="M21 21v-5h-5" />
        </svg>
      );
    case "calculator":
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <line x1="8" y1="6" x2="16" y2="6" />
          <line x1="8" y1="11" x2="10" y2="11" />
          <line x1="14" y1="11" x2="16" y2="11" />
          <line x1="8" y1="16" x2="10" y2="16" />
          <line x1="14" y1="16" x2="16" y2="16" />
        </svg>
      );
    case "share":
      return (
        <svg {...props}>
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.6" y1="13.5" x2="15.4" y2="17.5" />
          <line x1="15.4" y1="6.5" x2="8.6" y2="10.5" />
        </svg>
      );
    case "users":
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 19c0-3.3 3.1-6 7-6s7 2.7 7 6" />
          <circle cx="17.5" cy="9" r="2.5" />
          <path d="M18 13.5c2.2.5 4 2.3 4 5.5" />
        </svg>
      );
    case "bell":
      return (
        <svg {...props}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case "lock":
      return (
        <svg {...props}>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
          <path d="M3.3 8L12 13l8.7-5" />
          <path d="M12 13v9" />
        </svg>
      );
  }
}
