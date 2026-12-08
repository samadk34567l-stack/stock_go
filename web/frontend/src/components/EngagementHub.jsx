import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { stockgoApi } from "../services/api";
import { useLanguage } from "../i18n";
import "./EngagementHub.css";

const TABS = [
  { id: "notifications", label: "Notifications" },
  { id: "alerts", label: "Smart Alerts" },
  { id: "tracking", label: "Deal Tracking" },
  { id: "trust", label: "Trust Profile" },
  { id: "analytics", label: "Seller Analytics" },
  { id: "map", label: "Nearby Lots" },
  { id: "referrals", label: "Referral Rewards" },
  { id: "language", label: "Language" },
];

const money = (value) => `PKR ${Number(value || 0).toLocaleString("en-PK")}`;

export default function EngagementHub({ user, showToast }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, setLanguage, t } = useLanguage();
  const tab = searchParams.get("tab") || "notifications";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [alerts, setAlerts] = useState([]);
  const [alertForm, setAlertForm] = useState({ title: "Meri Smart Alert", category: "", city: user?.city || "", area: user?.area || "", keyword: "", maxPricePKR: "", minDiscountPercent: "" });
  const [proposals, setProposals] = useState([]);
  const [tracking, setTracking] = useState(null);
  const [trust, setTrust] = useState(null);
  const [trustUserId, setTrustUserId] = useState(user?._id || "");
  const [analytics, setAnalytics] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [nearbyCenter, setNearbyCenter] = useState(null);
  const [nearbyForm, setNearbyForm] = useState({ city: user?.city || "", area: user?.area || "", category: "" });
  const [referral, setReferral] = useState(null);
  const [referralCode, setReferralCode] = useState("");

  const setTab = (next) => setSearchParams({ tab: next });
  const fail = (err) => {
    setError(err.message || "Request fail ho gayi.");
    if (showToast) showToast(err.message || "Request fail ho gayi.", true);
  };

  const loadNotifications = useCallback(async () => {
    const data = await stockgoApi.getNotifications();
    setNotifications(data.notifications || []);
    setUnreadCount(data.unreadCount || 0);
  }, []);

  const loadAlerts = useCallback(async () => {
    const data = await stockgoApi.getSmartAlerts();
    setAlerts(data.smartAlerts || []);
  }, []);

  const loadProposals = useCallback(async () => {
    const [incoming, outgoing] = await Promise.allSettled([stockgoApi.getIncomingProposals(), stockgoApi.getOutgoingProposals()]);
    const list = [
      ...(incoming.status === "fulfilled" ? incoming.value.proposals || [] : []),
      ...(outgoing.status === "fulfilled" ? outgoing.value.proposals || [] : []),
    ];
    setProposals(list);
    if (list[0]?._id && !tracking) {
      const data = await stockgoApi.getDealTracking(list[0]._id);
      setTracking(data);
    }
  }, [tracking]);

  const loadTrust = useCallback(async (id = trustUserId) => {
    if (!id) return;
    const data = await stockgoApi.getTrustProfile(id);
    setTrust(data.trustProfile);
  }, [trustUserId]);

  const loadAnalytics = useCallback(async () => {
    const data = await stockgoApi.getSellerAnalytics();
    setAnalytics(data.sellerAnalytics);
  }, []);

  const loadNearby = useCallback(async () => {
    const data = await stockgoApi.getNearbyLots(nearbyForm);
    setNearby(data.nearbyLots || []);
    setNearbyCenter(data.center || null);
  }, [nearbyForm]);

  const loadReferral = useCallback(async () => {
    const data = await stockgoApi.getMyReferrals();
    setReferral(data);
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      setError("");
      try {
        if (tab === "notifications") await loadNotifications();
        if (tab === "alerts") await loadAlerts();
        if (tab === "tracking") await loadProposals();
        if (tab === "trust") await loadTrust();
        if (tab === "analytics") await loadAnalytics();
        if (tab === "map") await loadNearby();
        if (tab === "referrals") await loadReferral();
      } catch (err) {
        if (active) fail(err);
      } finally {
        if (active) setLoading(false);
      }
    };
    run();
    return () => { active = false; };
  }, [tab, loadNotifications, loadAlerts, loadProposals, loadTrust, loadAnalytics, loadNearby, loadReferral]);

  const mapSrc = useMemo(() => {
    const point = nearby[0]?.mapPoint || nearbyCenter || { lat: 30.3753, lng: 69.3451 };
    const delta = 0.25;
    const bbox = `${point.lng - delta},${point.lat - delta},${point.lng + delta},${point.lat + delta}`;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${point.lat},${point.lng}`;
  }, [nearby, nearbyCenter]);

  const createAlert = async (e) => {
    e.preventDefault();
    try {
      await stockgoApi.createSmartAlert(alertForm);
      await loadAlerts();
      if (showToast) showToast("Smart Alert save ho gaya hai.");
    } catch (err) { fail(err); }
  };

  const applyReferral = async (e) => {
    e.preventDefault();
    try {
      const data = await stockgoApi.applyReferralCode(referralCode);
      if (showToast) showToast(data.message);
      await loadReferral();
    } catch (err) { fail(err); }
  };

  return (
    <main className="sg-engagement">
      <section className="sg-engagement-hero">
        <p className="sg-engagement-kicker">StockGo Engagement</p>
        <h1>{t("engagement")}</h1>
        <p>Notifications, smart alerts, deal tracking, trust, analytics, nearby lots, referrals aur language ek jagah.</p>
      </section>

      <div className="sg-engagement-tabs" role="tablist" aria-label="Engagement features">
        {TABS.map((item) => (
          <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}>
            {item.label}{item.id === "notifications" && unreadCount ? ` (${unreadCount})` : ""}
          </button>
        ))}
      </div>

      {error ? <p className="sg-engagement-error">{error}</p> : null}
      {loading ? <p className="sg-engagement-muted">Load ho raha hai...</p> : null}

      {tab === "notifications" ? (
        <section className="sg-engagement-card">
          <div className="sg-engagement-row"><h2>Push Notifications</h2><button type="button" onClick={async () => { await stockgoApi.markAllNotificationsRead(); loadNotifications(); }}>Sab read karein</button></div>
          {notifications.length === 0 ? <p className="sg-engagement-muted">Abhi notifications nahi hain. New lot, bid, price drop aur deal updates yahan aayenge.</p> : notifications.map((item) => (
            <article key={item._id} className={`sg-engagement-item ${item.isRead ? "" : "unread"}`}>
              <strong>{item.title}</strong><p>{item.message}</p><small>{item.alertType} • {String(item.createdAt || "").slice(0, 10)}</small>
            </article>
          ))}
        </section>
      ) : null}

      {tab === "alerts" ? (
        <section className="sg-engagement-card">
          <h2>Smart Alerts</h2>
          <form className="sg-engagement-form" onSubmit={createAlert}>
            <input value={alertForm.title} onChange={(e) => setAlertForm({ ...alertForm, title: e.target.value })} placeholder="Alert title" />
            <input value={alertForm.category} onChange={(e) => setAlertForm({ ...alertForm, category: e.target.value })} placeholder="Category" />
            <input value={alertForm.city} onChange={(e) => setAlertForm({ ...alertForm, city: e.target.value })} placeholder="City" />
            <input value={alertForm.area} onChange={(e) => setAlertForm({ ...alertForm, area: e.target.value })} placeholder="Area" />
            <input value={alertForm.keyword} onChange={(e) => setAlertForm({ ...alertForm, keyword: e.target.value })} placeholder="Keyword" />
            <input value={alertForm.maxPricePKR} onChange={(e) => setAlertForm({ ...alertForm, maxPricePKR: e.target.value })} placeholder="Max price PKR" inputMode="numeric" />
            <input value={alertForm.minDiscountPercent} onChange={(e) => setAlertForm({ ...alertForm, minDiscountPercent: e.target.value })} placeholder="Min discount %" inputMode="numeric" />
            <button type="submit">Alert save karein</button>
          </form>
          {alerts.map((alert) => (
            <article key={alert._id} className="sg-engagement-item"><strong>{alert.title}</strong><p>{alert.category || "All categories"} • {alert.city || "All cities"} • {alert.keyword || "No keyword"}</p><small>{alert.isActive ? "Active" : "Paused"} • Matches {alert.matchedCount || 0}</small></article>
          ))}
        </section>
      ) : null}

      {tab === "tracking" ? (
        <section className="sg-engagement-card">
          <h2>Live Deal Tracking</h2>
          <select value={tracking?.proposal?._id || ""} onChange={async (e) => setTracking(await stockgoApi.getDealTracking(e.target.value))}>
            <option value="">Deal choose karein</option>
            {proposals.map((proposal) => <option key={proposal._id} value={proposal._id}>{proposal.targetListing?.title || proposal._id} • {proposal.status}</option>)}
          </select>
          {tracking?.timeline?.map((step) => (
            <article key={step.key} className={`sg-engagement-step ${step.status}`}><span>{step.status === "done" ? "✓" : step.status === "current" ? "•" : "○"}</span><div><strong>{step.title}</strong><small>{step.at ? String(step.at).slice(0, 10) : "Pending"}</small></div></article>
          ))}
        </section>
      ) : null}

      {tab === "trust" ? (
        <section className="sg-engagement-card">
          <h2>Trust Profile</h2>
          <form className="sg-engagement-form" onSubmit={(e) => { e.preventDefault(); loadTrust(); }}>
            <input value={trustUserId} onChange={(e) => setTrustUserId(e.target.value)} placeholder="Shop user ID" />
            <button type="submit">Profile dekhein</button>
          </form>
          {trust ? <div className="sg-engagement-stats"><div><strong>{trust.trustScore}</strong><span>Trust score</span></div><div><strong>{trust.completedDeals}</strong><span>Completed deals</span></div><div><strong>{trust.ratingAverage}</strong><span>Rating</span></div><div><strong>{trust.vouches}</strong><span>Vouches</span></div></div> : null}
          {trust?.badges?.map((badge) => <span key={badge} className="sg-engagement-badge">{badge}</span>)}
          {trust?.reviews?.map((review) => <article key={review._id} className="sg-engagement-item"><strong>{review.stars} stars</strong><p>{review.reviewNote || "Review"}</p></article>)}
        </section>
      ) : null}

      {tab === "analytics" ? (
        <section className="sg-engagement-card">
          <h2>Seller Analytics</h2>
          {analytics ? <div className="sg-engagement-stats"><div><strong>{analytics.totalViews}</strong><span>Views</span></div><div><strong>{analytics.proposalsReceived}</strong><span>Bids/offers</span></div><div><strong>{analytics.conversionPercent}%</strong><span>Conversion</span></div><div><strong>{money(analytics.estimatedMunafaPKR)}</strong><span>Estimated munafa</span></div></div> : null}
          {analytics?.topListings?.map((listing) => <article key={listing._id} className="sg-engagement-item"><strong>{listing.title}</strong><p>{listing.views} views • {listing.watchers} watchers • {listing.discountPercent}% discount</p></article>)}
        </section>
      ) : null}

      {tab === "map" ? (
        <section className="sg-engagement-card">
          <h2>Map Nearby Lots</h2>
          <form className="sg-engagement-form" onSubmit={(e) => { e.preventDefault(); loadNearby(); }}>
            <input value={nearbyForm.city} onChange={(e) => setNearbyForm({ ...nearbyForm, city: e.target.value })} placeholder="City" />
            <input value={nearbyForm.area} onChange={(e) => setNearbyForm({ ...nearbyForm, area: e.target.value })} placeholder="Area" />
            <input value={nearbyForm.category} onChange={(e) => setNearbyForm({ ...nearbyForm, category: e.target.value })} placeholder="Category" />
            <button type="submit">Nearby lots dekhein</button>
          </form>
          <iframe title="Nearby lots map" className="sg-engagement-map" src={mapSrc} loading="lazy" />
          {nearby.map((entry) => <article key={entry.listing._id} className="sg-engagement-item"><strong>{entry.listing.title}</strong><p>{entry.distanceLabel} • {entry.sellerArea}, {entry.sellerCity} • {money(entry.listing.askingClearancePrice)}</p></article>)}
        </section>
      ) : null}

      {tab === "referrals" ? (
        <section className="sg-engagement-card">
          <h2>Referral Rewards</h2>
          <p>Apna code: <strong>{referral?.referralCode || user?.referralCode || "Load ho raha hai"}</strong></p>
          <p>Points: <strong>{referral?.referralPoints || 0}</strong></p>
          <form className="sg-engagement-form" onSubmit={applyReferral}>
            <input value={referralCode} onChange={(e) => setReferralCode(e.target.value)} placeholder="Dost ka referral code" />
            <button type="submit">Code apply karein</button>
          </form>
          {referral?.rewards?.map((reward) => <article key={reward._id} className="sg-engagement-item"><strong>{reward.status}</strong><p>Referrer {reward.referrerPoints} points • New shop {reward.referredPoints} points</p></article>)}
        </section>
      ) : null}

      {tab === "language" ? (
        <section className="sg-engagement-card">
          <h2>Urdu / English</h2>
          <p className="sg-engagement-muted">Language switch top bar aur main labels par apply hota hai.</p>
          <div className="sg-engagement-row">
            <button type="button" className={language === "en" ? "active" : ""} onClick={() => setLanguage("en")}>English</button>
            <button type="button" className={language === "ur" ? "active" : ""} onClick={() => setLanguage("ur")}>Roman Urdu</button>
          </div>
        </section>
      ) : null}
    </main>
  );
}
