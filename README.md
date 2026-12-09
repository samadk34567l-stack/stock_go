# StockGo — B2B Deadstock & Near-Expiry Smart Barter Exchange

**StockGo** is a Pakistan-focused B2B wholesale marketplace built for shopkeepers, distributors, bulk liquidators, and brand factories to liquidate **near-expiry**, **deadstock**, **factory seconds**, and **e-commerce return** inventory through **Cash Bids**, **Smart Barter Swaps**, **Live Flash Auctions**, and **Group-Buy Syndicates**.

---

## Live Deployment

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Web Frontend** | Vercel (React + Vite) | https://stockgo-frontend.vercel.app |
| **Backend API** | Railway (Node.js + Express + Socket.io) | https://stockgo-backend-production.up.railway.app |
| **Mobile App (Android APK)** | Expo EAS Build (React Native) | https://expo.dev/artifacts/eas/IHIE9a9mjvuVl8EY-Vi8aUWousX2Gyq4it_i0nhyCzs.apk |
| **Expo Build & QR Install** | Expo EAS Dashboard | https://expo.dev/accounts/abdul-stockgos-team/projects/stockgo-mobile/builds/ebf68193-e177-4b13-aa16-6caf11870d5e |
| **Expo Project** | Expo Dashboard | https://expo.dev/accounts/abdul-stockgos-team/projects/stockgo-mobile |
| **Health Check** | Railway | https://stockgo-backend-production.up.railway.app/health |
| **Readiness Check** | Railway + MongoDB Atlas | https://stockgo-backend-production.up.railway.app/ready |

---

## Demo Accounts

Use these pre-verified accounts to test both the **Super Admin Control Center** and the **Verified Shopkeeper** workflows directly on https://stockgo-frontend.vercel.app/auth:

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@stockgo.pk` | `Admin@12345` | Admin Control Center (`/admin-investor`), KYC Approvals, Top-Up Approvals, Disputes, Launch Readiness & Analytics |
| **Verified Shopkeeper** | `shopkeeper.stockgo@gmail.com` | `Shop@12345` | Post Lots, Marketplace Feed, Cash Bids & Barter Swaps, Wallet, Live Auctions, Mandi Hub, AI Tools & All Trader Features |

> **Note:** These are demo credentials for testing and portfolio review. Change passwords before onboarding real production traders.

---

## Key Features

- **Marketplace & Godam Inventory:** Post near-expiry or deadstock cartons with urgency badges, condition grades, batch numbers, partial-lot MOQ, and 10% instant price drops.
- **Cash Bids & Smart Barter Engine:** Submit cash bids, preview automatic barter math, propose stock-for-stock swaps (plus triangular barter rings), counter-offer, or withdraw.
- **48-Hour Ex-Shop Gate Pass & OTP Handover:** Unlock verified contacts, generate printable QR Gate Passes, schedule bazaar pickup windows, record partial pickup trips, and complete inspection-backed OTP handovers.
- **Encrypted In-Deal Chat:** Real-time Socket.io chat with text and voice notes per proposal.
- **Live Wholesale Auctions & Group-Buy Syndicates:** 24-hour timed flash auctions, auto-bidding, and split-lot committee syndicate pools.
- **Pakistan Mandi Specials:** Dukandar Munafa Calculator, Mandi Parcha posters, Bonus Carton Schemes, Seasonal Clearance Mela, Godam Safai Pallets, Cold-Chain Vault, Port Container Lots, Export Leftovers, DRAP/Halal Badges, Transit Takaful, and Mandi Zimanat Vouches.
- **AI & Pro SaaS Suite:** AI Fair Clearance Price Predictor, AI Barter/Buyer Recommendations, AI Deal Agent & Multi-Agent Suite, ERP Inventory Health Scanner, City Arbitrage Radar, Murabaha Trade Credit, Seller CRM, Branches/Staff, Delivery Challans, and Liquidation Tax Write-Off Certificates.
- **Admin Control Center:** KYC verification queue, Wallet Top-Up receipt reviews, defect dispute resolution, platform revenue analytics, investor audit reports, and launch readiness diagnostics.
- **Expo React Native Mobile App:** Dedicated mobile app in `mobile/` supporting Android & iOS with camera/QR scanning, push notifications, voice notes, and full API parity.

---

## Tech Stack

- **Frontend:** React 19, React Router v7, Vite 6, Tailwind CSS, Socket.io Client
- **Backend:** Node.js 20+, Express 5, Mongoose / MongoDB Atlas, Socket.io, JWT Auth, Bcryptjs, Multer, Cloudinary
- **Mobile:** React Native (Expo SDK 52), React Navigation, AsyncStorage, Expo Camera / Image Picker / AV / Notifications
- **Hosting:** Vercel (Frontend), Railway (Backend), MongoDB Atlas (Database)

---

## Repository Structure

```text
stockgo-complete/
├── web/
│   ├── backend/        # Express + Socket.io + MongoDB REST API
│   └── frontend/       # React + Vite + Tailwind Web Application
├── mobile/             # Expo React Native Mobile Application
├── render.yaml         # Optional Render Blueprint configuration
└── .gitignore          # Single root gitignore (excludes env files & node_modules)
```

---

## Local Development Setup

### 1. Backend (`web/backend`)
```bash
cd web/backend
npm install
```
Create a local `.env` file inside `web/backend/` with your own `MONGO_URI`, `JWT_SECRET`, `CLOUDINARY_*`, and `AI_PROVIDER_API_KEY`, then start the server:
```bash
npm start
# Runs on http://localhost:5000
```

### 2. Frontend (`web/frontend`)
```bash
cd web/frontend
npm install
npm run dev
# Runs on http://localhost:5173 (proxies /api, /health, /ready, /socket.io to localhost:5000)
```

### 3. Mobile App (`mobile`)
```bash
cd mobile
npm install
npx expo start
```
Set `EXPO_PUBLIC_API_URL=https://stockgo-backend-production.up.railway.app` (or update `expo.extra.apiUrl` in `mobile/app.json`) to connect the mobile app to the live Railway backend.
