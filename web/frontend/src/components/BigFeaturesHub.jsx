import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { stockgoApi } from "../services/api";
import "./BigFeaturesHub.css";

const TABS = [
  { id: "manifest", label: "Pallet Manifest" },
  { id: "autobid", label: "Auto-Bid" },
  { id: "freight", label: "Freight Quote" },
  { id: "storefronts", label: "Brand Storefronts" },
  { id: "follow", label: "Follow Shop" },
  { id: "calendar", label: "Auction Calendar" },
  { id: "rfq", label: "RFQ Quotes" },
  { id: "reels", label: "Lot Reels/Stories" },
  { id: "live", label: "Live Selling" },
  { id: "saved", label: "Saved Lots & Share" },
];

const money = (value) => `PKR ${Number(value || 0).toLocaleString("en-PK")}`;

export default function BigFeaturesHub({ user, showToast }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "manifest";
  const [error, setError] = useState("");
  const [manifest, setManifest] = useState(null);
  const [manifestForm, setManifestForm] = useState({ listingId: "", palletType: "Mixed Pallet", manifestText: "Item name, 10, Grade_A_Sealed, 1000, Notes" });
  const [autoBidForm, setAutoBidForm] = useState({ listingId: "", maxBidPKR: "", incrementPKR: "1000" });
  const [autoBids, setAutoBids] = useState([]);
  const [freightForm, setFreightForm] = useState({ listingId: "", fromCity: user?.city || "", toCity: "", cartons: "10", weightKg: "", vehicleType: "Suzuki" });
  const [freightQuote, setFreightQuote] = useState(null);
  const [storefronts, setStorefronts] = useState([]);
  const [storefront, setStorefront] = useState(null);
  const [following, setFollowing] = useState([]);
  const [calendar, setCalendar] = useState({ endingSoon: [], upcoming: [], liveSellingSessions: [] });
  const [rfqForm, setRfqForm] = useState({ demandId: "", quotePricePKR: "", cartons: "", message: "" });
  const [rfqQuotes, setRfqQuotes] = useState([]);
  const [reelForm, setReelForm] = useState({ listingId: "", mediaUrl: "", mediaType: "photo", caption: "", isStory: false });
  const [reels, setReels] = useState([]);
  const [liveForm, setLiveForm] = useState({ title: "", listingId: "", streamUrl: "", startNow: false });
  const [liveSessions, setLiveSessions] = useState([]);
  const [savedLots, setSavedLots] = useState([]);
  const [shareText, setShareText] = useState("");

  const setTab = (next) => setSearchParams({ tab: next });
  const fail = (err) => {
    setError(err.message || "Request fail ho gayi.");
    if (showToast) showToast(err.message || "Request fail ho gayi.", true);
  };

  const loadStorefronts = useCallback(async () => {
    const data = await stockgoApi.getStorefronts({});
    setStorefronts(data.storefronts || []);
  }, []);

  const loadFollowing = useCallback(async () => {
    const data = await stockgoApi.getFollowing();
    setFollowing(data.following || []);
  }, []);

  const loadAutoBids = useCallback(async () => {
    const data = await stockgoApi.getMyAutoBids();
    setAutoBids(data.autoBids || []);
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        setError("");
        if (tab === "storefronts" || tab === "follow") await loadStorefronts();
        if (tab === "follow") await loadFollowing();
        if (tab === "autobid") await loadAutoBids();
        if (tab === "calendar") setCalendar(await stockgoApi.getAuctionCalendar());
        if (tab === "reels") setReels((await stockgoApi.getLotReels()).reels || []);
        if (tab === "live") setLiveSessions((await stockgoApi.getLiveSellingSessions()).sessions || []);
        if (tab === "saved") setSavedLots((await stockgoApi.getSavedLots()).savedLots || []);
      } catch (err) {
        fail(err);
      }
    };
    run();
  }, [tab, loadStorefronts, loadFollowing, loadAutoBids]);

  const loadManifest = async (e) => {
    e.preventDefault();
    try {
      setManifest(await stockgoApi.getManifest(manifestForm.listingId));
    } catch (err) { fail(err); }
  };

  const saveManifest = async () => {
    try {
      const data = await stockgoApi.updateManifest(manifestForm.listingId, manifestForm);
      setManifest(data);
      if (showToast) showToast(data.message);
    } catch (err) { fail(err); }
  };

  const saveAutoBid = async (e) => {
    e.preventDefault();
    try {
      const data = await stockgoApi.setAutoBid(autoBidForm);
      if (showToast) showToast(data.message);
      await loadAutoBids();
    } catch (err) { fail(err); }
  };

  const saveFreight = async (e) => {
    e.preventDefault();
    try {
      const data = await stockgoApi.createFreightQuote(freightForm);
      setFreightQuote(data.freightQuote);
      if (showToast) showToast(data.message);
    } catch (err) { fail(err); }
  };

  const openStorefront = async (id) => {
    try {
      const data = await stockgoApi.getStorefront(id);
      setStorefront(data.storefront);
    } catch (err) { fail(err); }
  };

  return (
    <main className="sg-bigfeatures">
      <section className="sg-bigfeatures-hero">
        <p>B-Stock Style Tools</p>
        <h1>Big Marketplace Features</h1>
        <span>Pallet manifest, auto-bid, freight quote, brand storefronts aur follow shop.</span>
      </section>
      <div className="sg-bigfeatures-tabs">
        {TABS.map((item) => <button key={item.id} type="button" className={tab === item.id ? "active" : ""} onClick={() => setTab(item.id)}>{item.label}</button>)}
      </div>
      {error ? <p className="sg-bigfeatures-error">{error}</p> : null}

      {tab === "manifest" ? (
        <section className="sg-bigfeatures-card">
          <h2>Pallet Manifest</h2>
          <form className="sg-bigfeatures-form" onSubmit={loadManifest}>
            <input value={manifestForm.listingId} onChange={(e) => setManifestForm({ ...manifestForm, listingId: e.target.value })} placeholder="Listing ID" />
            <input value={manifestForm.palletType} onChange={(e) => setManifestForm({ ...manifestForm, palletType: e.target.value })} placeholder="Pallet type" />
            <textarea value={manifestForm.manifestText} onChange={(e) => setManifestForm({ ...manifestForm, manifestText: e.target.value })} placeholder="Item, quantity, condition, retail value, notes" />
            <button type="submit">Manifest dekhein</button>
            <button type="button" onClick={saveManifest}>Manifest save karein</button>
          </form>
          {manifest ? <div><p>Total items: <strong>{manifest.totalItems}</strong> • Retail value: <strong>{money(manifest.totalRetailValuePKR)}</strong></p>{manifest.manifestItems?.map((item, index) => <article key={index} className="sg-bigfeatures-item"><strong>{item.itemName}</strong><p>{item.quantity} pcs • {item.condition} • {money(item.retailValuePKR)}</p></article>)}</div> : null}
        </section>
      ) : null}

      {tab === "autobid" ? (
        <section className="sg-bigfeatures-card">
          <h2>Auto-Bid</h2>
          <form className="sg-bigfeatures-form" onSubmit={saveAutoBid}>
            <input value={autoBidForm.listingId} onChange={(e) => setAutoBidForm({ ...autoBidForm, listingId: e.target.value })} placeholder="Auction listing ID" />
            <input value={autoBidForm.maxBidPKR} onChange={(e) => setAutoBidForm({ ...autoBidForm, maxBidPKR: e.target.value })} placeholder="Max bid PKR" inputMode="numeric" />
            <input value={autoBidForm.incrementPKR} onChange={(e) => setAutoBidForm({ ...autoBidForm, incrementPKR: e.target.value })} placeholder="Increment PKR" inputMode="numeric" />
            <button type="submit">Auto-bid set karein</button>
          </form>
          {autoBids.map((bid) => <article key={bid._id} className="sg-bigfeatures-item"><strong>{bid.listing?.title || bid.listing}</strong><p>Max {money(bid.maxBidPKR)} • Last auto-bid {money(bid.lastAutoBidPKR)} • Triggered {bid.triggeredCount}</p></article>)}
        </section>
      ) : null}

      {tab === "freight" ? (
        <section className="sg-bigfeatures-card">
          <h2>Freight Quote</h2>
          <form className="sg-bigfeatures-form" onSubmit={saveFreight}>
            <input value={freightForm.fromCity} onChange={(e) => setFreightForm({ ...freightForm, fromCity: e.target.value })} placeholder="From city" />
            <input value={freightForm.toCity} onChange={(e) => setFreightForm({ ...freightForm, toCity: e.target.value })} placeholder="To city" />
            <input value={freightForm.cartons} onChange={(e) => setFreightForm({ ...freightForm, cartons: e.target.value })} placeholder="Cartons" inputMode="numeric" />
            <input value={freightForm.weightKg} onChange={(e) => setFreightForm({ ...freightForm, weightKg: e.target.value })} placeholder="Weight kg" inputMode="numeric" />
            <input value={freightForm.vehicleType} onChange={(e) => setFreightForm({ ...freightForm, vehicleType: e.target.value })} placeholder="Vehicle type" />
            <button type="submit">Quote lein</button>
          </form>
          {freightQuote ? <div className="sg-bigfeatures-stats"><div><strong>{freightQuote.distanceKm} km</strong><span>Distance</span></div><div><strong>{money(freightQuote.estimatedCostPKR)}</strong><span>Transport</span></div><div><strong>{money(freightQuote.loaderCostPKR)}</strong><span>Loading</span></div><div><strong>{money(freightQuote.totalCostPKR)}</strong><span>Total estimate</span></div></div> : null}
        </section>
      ) : null}

      {tab === "storefronts" || tab === "follow" ? (
        <section className="sg-bigfeatures-card">
          <h2>{tab === "follow" ? "Follow Shop" : "Brand Storefronts"}</h2>
          {tab === "follow" ? <p>Following: <strong>{following.length}</strong> shops</p> : null}
          <div className="sg-bigfeatures-grid">
            {storefronts.map((shop) => (
              <article key={shop._id} className="sg-bigfeatures-item">
                <strong>{shop.officialBrandTitle || shop.shopName}</strong>
                <p>{shop.area}, {shop.city} • {shop.activeListings} lots • {shop.followers} followers</p>
                <button type="button" onClick={() => openStorefront(shop._id)}>Storefront dekhein</button>
                <button type="button" onClick={async () => { await stockgoApi.followShop(shop._id); loadStorefronts(); loadFollowing(); }}>Follow karein</button>
              </article>
            ))}
          </div>
          {storefront ? <div><h3>{storefront.shopName}</h3><p>{storefront.followers} followers • {storefront.isFollowing ? "Following" : "Not following"}</p>{storefront.listings?.map((listing) => <article key={listing._id} className="sg-bigfeatures-item"><strong>{listing.title}</strong><p>{money(listing.askingClearancePrice)} • {listing.availableCartons} cartons</p></article>)}</div> : null}
        </section>
      ) : null}
      {tab === "calendar" ? (
        <section className="sg-bigfeatures-card"><h2>Auction Calendar</h2><h3>Ending soon</h3>{calendar.endingSoon?.map((item) => <article key={item.listingId} className="sg-bigfeatures-item"><strong>{item.title}</strong><p>{new Date(item.auctionEndsAt).toLocaleString()} • Current {money(item.currentHighestBidPKR)}</p></article>)}<h3>Upcoming</h3>{calendar.upcoming?.map((item) => <article key={item.listingId} className="sg-bigfeatures-item"><strong>{item.title}</strong><p>{new Date(item.auctionEndsAt).toLocaleString()}</p></article>)}</section>
      ) : null}
      {tab === "rfq" ? (
        <section className="sg-bigfeatures-card"><h2>RFQ Quotes</h2><form className="sg-bigfeatures-form" onSubmit={async (e) => { e.preventDefault(); const data = await stockgoApi.createRfqQuote(rfqForm.demandId, rfqForm); if (showToast) showToast(data.message); setRfqQuotes((await stockgoApi.getRfqQuotes(rfqForm.demandId)).quotes || []); }}><input value={rfqForm.demandId} onChange={(e) => setRfqForm({ ...rfqForm, demandId: e.target.value })} placeholder="Wanted/RFQ demand ID" /><input value={rfqForm.quotePricePKR} onChange={(e) => setRfqForm({ ...rfqForm, quotePricePKR: e.target.value })} placeholder="Quote price PKR" /><input value={rfqForm.cartons} onChange={(e) => setRfqForm({ ...rfqForm, cartons: e.target.value })} placeholder="Cartons" /><input value={rfqForm.message} onChange={(e) => setRfqForm({ ...rfqForm, message: e.target.value })} placeholder="Message" /><button type="submit">Quote bhejein</button></form>{rfqQuotes.map((quote) => <article key={quote._id} className="sg-bigfeatures-item"><strong>{money(quote.quotePricePKR)}</strong><p>{quote.cartons} cartons • {quote.status}</p></article>)}</section>
      ) : null}
      {tab === "reels" ? (
        <section className="sg-bigfeatures-card"><h2>Lot Reels/Stories</h2><form className="sg-bigfeatures-form" onSubmit={async (e) => { e.preventDefault(); const data = await stockgoApi.createLotReel(reelForm); if (showToast) showToast(data.message); setReels((await stockgoApi.getLotReels()).reels || []); }}><input value={reelForm.listingId} onChange={(e) => setReelForm({ ...reelForm, listingId: e.target.value })} placeholder="Listing ID" /><input value={reelForm.mediaUrl} onChange={(e) => setReelForm({ ...reelForm, mediaUrl: e.target.value })} placeholder="Photo/video URL" /><input value={reelForm.caption} onChange={(e) => setReelForm({ ...reelForm, caption: e.target.value })} placeholder="Caption" /><button type="submit">Reel lagayein</button></form>{reels.map((reel) => <article key={reel._id} className="sg-bigfeatures-item"><strong>{reel.caption}</strong><p>{reel.mediaType} • {reel.viewsCount} views</p></article>)}</section>
      ) : null}
      {tab === "live" ? (
        <section className="sg-bigfeatures-card"><h2>Live Selling</h2><form className="sg-bigfeatures-form" onSubmit={async (e) => { e.preventDefault(); const data = await stockgoApi.createLiveSellingSession(liveForm); if (showToast) showToast(data.message); setLiveSessions((await stockgoApi.getLiveSellingSessions()).sessions || []); }}><input value={liveForm.title} onChange={(e) => setLiveForm({ ...liveForm, title: e.target.value })} placeholder="Live title" /><input value={liveForm.listingId} onChange={(e) => setLiveForm({ ...liveForm, listingId: e.target.value })} placeholder="Listing ID optional" /><input value={liveForm.streamUrl} onChange={(e) => setLiveForm({ ...liveForm, streamUrl: e.target.value })} placeholder="Stream URL optional" /><button type="submit">Live session banayein</button></form>{liveSessions.map((session) => <article key={session._id} className="sg-bigfeatures-item"><strong>{session.title}</strong><p>{session.status} • {session.viewers?.length || 0} viewers</p><button type="button" onClick={async () => { await stockgoApi.updateLiveSellingSession(session._id, "join"); setLiveSessions((await stockgoApi.getLiveSellingSessions()).sessions || []); }}>Join karein</button></article>)}</section>
      ) : null}
      {tab === "saved" ? (
        <section className="sg-bigfeatures-card"><h2>Saved Lots & Share</h2>{savedLots.map((listing) => <article key={listing._id} className="sg-bigfeatures-item"><strong>{listing.title}</strong><p>{money(listing.askingClearancePrice)}</p><button type="button" onClick={async () => setShareText((await stockgoApi.getShareLot(listing._id)).shareText)}>Share text banayein</button></article>)}{shareText ? <pre>{shareText}</pre> : null}</section>
      ) : null}
    </main>
  );
}
