import React from "react";
import { SgIcon, StockGoBrandLogo } from "./SgIcons";
import "./PublicHome.css";

const HELP_CARDS = [
  {
    icon: "store",
    title: "Turn dead stock into cash",
    text: "Sell stock stuck in your godown to verified shopkeepers and wholesalers and bring your cash flow back.",
  },
  {
    icon: "clock",
    title: "Stop near-expiry losses",
    text: "Reach the right buyer before expiry, so your stock never goes to waste.",
  },
  {
    icon: "refresh",
    title: "Swap stock with barter",
    text: "No cash? Swap your extra stock for the stock another shop needs, with smart barter.",
  },
];

const ROLE_CARDS = [
  {
    icon: "store",
    title: "Shopkeeper",
    text: "Post your shop's dead stock, get offers, and hand over safely with a gate pass.",
  },
  {
    icon: "warehouse",
    title: "Wholesaler / Liquidator",
    text: "Buy faster with bulk lots, auctions and wanted stock, and close clearance deals.",
  },
  {
    icon: "shield",
    title: "Factory / Brand",
    text: "Take factory outlets, batch QR and leftover stock to a verified trade network.",
  },
];

export default function PublicHome({ onLogin, onSignup }) {
  return (
    <div className="sg-public-home">
      <header className="sg-public-topbar">
        <div className="sg-public-brand">
          <StockGoBrandLogo size={42} />
          <div>
            <strong>StockGo</strong>
            <span>B2B Dead-Stock Exchange</span>
          </div>
        </div>
        <div className="sg-public-actions">
          <button type="button" className="sg-public-login" onClick={onLogin}>
            Login
          </button>
          <button type="button" className="sg-public-signup" onClick={onSignup}>
            Signup
          </button>
        </div>
      </header>

      <section className="sg-public-hero" aria-labelledby="sg-public-title">
        <div className="sg-public-hero-copy">
          <span className="sg-public-badge">For shopkeepers across Pakistan</span>
          <h1 id="sg-public-title">Turn your shop's stuck stock into cash or barter.</h1>
          <p>
            StockGo connects shopkeepers, wholesalers and factories with verified
            buyers for near-expiry and dead stock, so stock moves to the right shop
            instead of sitting in the godown.
          </p>
          <div className="sg-public-hero-buttons">
            <button type="button" className="sg-public-primary" onClick={onSignup}>
              Sign Up Your Shop
            </button>
            <button type="button" className="sg-public-secondary" onClick={onLogin}>
              Log In
            </button>
          </div>
          <div className="sg-public-proof-strip" aria-label="Marketplace proof points">
            <div><strong>Manifest lots</strong><span>See pallet items first</span></div>
            <div><strong>Auction calendar</strong><span>Don't miss lots ending soon</span></div>
            <div><strong>Cash on the spot</strong><span>Pay after inspecting the goods</span></div>
            <div><strong>1% + 1%</strong><span>Wallet commission only</span></div>
          </div>
          <ul className="sg-public-trust" aria-label="StockGo benefits">
            <li><SgIcon name="shield" size={15} /> Verified shops</li>
            <li><SgIcon name="ticket" size={15} /> Safe gate-pass</li>
            <li><SgIcon name="wallet" size={15} /> Wallet ledger</li>
          </ul>
        </div>

        <div className="sg-public-hero-media">
          <img
            src="/shopkeeper-hero.jpg"
            alt="A shopkeeper checking stock at his shop counter"
          />
          <div className="sg-public-media-card">
            <strong>Smart stock movement</strong>
            <span>Near-expiry lots • 48h gate-pass • Smart barter</span>
          </div>
        </div>
      </section>

      <section className="sg-public-category-strip" aria-label="StockGo categories">
        {["Grocery & FMCG", "Medical", "Cosmetics", "Garments", "Electronics", "Factory Seconds"].map((cat) => (
          <span key={cat}>{cat}</span>
        ))}
      </section>

      <section className="sg-public-section" aria-labelledby="sg-about-title">
        <div className="sg-public-section-head">
          <span>About StockGo</span>
          <h2 id="sg-about-title">How does StockGo help your shop?</h2>
          <p>
            Every shop has some slow-moving stock. StockGo turns that stock into
            another shop's need, and turns a loss into profit.
          </p>
        </div>
        <div className="sg-public-card-grid">
          {HELP_CARDS.map((card) => (
            <article key={card.title} className="sg-public-card">
              <span className="sg-public-card-icon"><SgIcon name={card.icon} size={20} /></span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="sg-public-section sg-public-roles" aria-labelledby="sg-roles-title">
        <div className="sg-public-section-head">
          <span>Role-based access</span>
          <h2 id="sg-roles-title">After login, you get a dashboard for your role</h2>
          <p>
            Shopkeepers, wholesalers and factories work differently. After login,
            StockGo shows you first the tools that matter most for your role.
          </p>
        </div>
        <div className="sg-public-card-grid">
          {ROLE_CARDS.map((card) => (
            <article key={card.title} className="sg-public-card sg-public-role-card">
              <span className="sg-public-card-icon"><SgIcon name={card.icon} size={20} /></span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
              <button type="button" onClick={onSignup}>Start with this role</button>
            </article>
          ))}
        </div>
      </section>

      <section className="sg-public-cta" aria-label="StockGo signup">
        <div>
          <h2>Bring your shop to StockGo</h2>
          <p>Sign up, complete KYC, and post your first lot.</p>
        </div>
        <button type="button" className="sg-public-primary" onClick={onSignup}>
          Free Signup
        </button>
      </section>
    </div>
  );
}
