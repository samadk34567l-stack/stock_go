import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Button, Card, EmptyState, ErrorText, FeatureRow, Field, Screen, SectionHeader, StatCard, Title } from "../components";
import { getFeature } from "../features";
import { useLanguage } from "../LanguageContext";
import { colors, layout, money } from "../theme";

const openFeature = (navigation, featureId) => {
  const feature = getFeature(featureId);
  if (feature?.screen === "Language") {
    navigation.navigate("Language");
    return;
  }
  if (feature?.screen === "PostLot") {
    navigation.navigate("PostLot");
    return;
  }
  navigation.navigate("FeatureDetail", { featureId });
};

function FeatureList({ navigation, ids = [] }) {
  return (
    <>
      {(ids || []).map((id) => {
        const feature = getFeature(id);
        if (!feature) return null;
        return (
          <FeatureRow
            key={id}
            icon={feature.icon}
            title={feature.title}
            subtitle={feature.subtitle}
            onPress={() => openFeature(navigation, id)}
          />
        );
      })}
    </>
  );
}

function Tabs({ tabs, active, onChange }) {
  return (
    <View style={styles.tabs}>
      {tabs.map((tab) => (
        <Button key={tab.id} title={tab.label} variant={active === tab.id ? "primary" : "secondary"} onPress={() => onChange(tab.id)} />
      ))}
    </View>
  );
}

export function TraderDashboardScreen({ navigation }) {
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const data = await api.getSellerAnalytics();
      setAnalytics(data.sellerAnalytics);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}>
        <Title subtitle="Web Trader Dashboard ki mobile copy: expiry alerts, credit aur seller performance.">Trader Dashboard</Title>
        <ErrorText>{error}</ErrorText>
        <View style={styles.stats}>
          <StatCard label="Views" value={analytics?.totalViews ?? "-"} />
          <StatCard label="Bids" value={analytics?.proposalsReceived ?? "-"} />
          <StatCard label="Conversion" value={analytics ? `${analytics.conversionPercent}%` : "-"} />
          <StatCard label="Munafa" value={analytics ? money(analytics.estimatedMunafaPKR) : "-"} />
        </View>
        <SectionHeader title="Dashboard Tools" subtitle="Web dashboard wale tools mobile layout mein." />
        <FeatureList navigation={navigation} ids={["seller-analytics", "credit-score", "erp-scanner", "my-godam", "price-drop"]} />
      </ScrollView>
    </Screen>
  );
}

export function MandiHubScreen({ navigation }) {
  const [tab, setTab] = useState("mela");
  const tabFeatures = {
    mela: ["seasonal-mela"],
    schemes: ["bonus-schemes"],
    pallets: ["godam-pallets"],
    coldchain: ["cold-chain"],
    logistics: ["partial-pickup", "transit-takaful", "pickup-window"],
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web Mandi Hub ki mobile copy: mela, schemes, pallets aur cold-chain.">Mandi Hub</Title>
        <Tabs tabs={[{ id: "mela", label: "Mela" }, { id: "schemes", label: "Schemes" }, { id: "pallets", label: "Pallets" }, { id: "coldchain", label: "Cold-Chain" }, { id: "logistics", label: "Logistics" }]} active={tab} onChange={setTab} />
        <FeatureList navigation={navigation} ids={tabFeatures[tab]} />
      </ScrollView>
    </Screen>
  );
}

export function PortExportBadgesScreen({ navigation }) {
  const [tab, setTab] = useState("port_export");
  const tabFeatures = {
    port_export: ["port-export", "export-leftovers", "standing-supply"],
    damp_weekly: ["damp-stalls", "weekly-stalls"],
    badges_sample: ["badges-samples", "sample-trial", "company-replacement"],
    booker_vouch_esg: ["booker-vouch-esg", "booker-earnings", "zimanat-vouch"],
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web Port, Export & Badges ki mobile copy.">Port, Export & Badges</Title>
        <Tabs tabs={[{ id: "port_export", label: "Port" }, { id: "damp_weekly", label: "Damp" }, { id: "badges_sample", label: "Badges" }, { id: "booker_vouch_esg", label: "Booker" }]} active={tab} onChange={setTab} />
        <FeatureList navigation={navigation} ids={tabFeatures[tab]} />
      </ScrollView>
    </Screen>
  );
}

export function AiVipFactoryScreen({ navigation }) {
  const [tab, setTab] = useState("vip_sniper");
  const tabFeatures = {
    vip_sniper: ["vip-sniper", "sniper-rules"],
    ai_triangle: ["ai-price", "ai-recommendations", "barter-ring"],
    factory_qr: ["factory-outlet", "qr-scan"],
    credit_erp: ["credit-score", "murabaha", "erp-scanner"],
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web AI & Enterprise hub ki mobile copy.">AI, VIP & Factory</Title>
        <Tabs tabs={[{ id: "vip_sniper", label: "VIP" }, { id: "ai_triangle", label: "AI" }, { id: "factory_qr", label: "Factory" }, { id: "credit_erp", label: "Credit" }]} active={tab} onChange={setTab} />
        <FeatureList navigation={navigation} ids={tabFeatures[tab]} />
      </ScrollView>
    </Screen>
  );
}

export function LiveAuctionsScreen({ navigation }) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web Live Auctions board ki mobile copy.">Live Auctions</Title>
        <FeatureList navigation={navigation} ids={["live-auctions", "start-auction", "cash-bid", "syndicate"]} />
      </ScrollView>
    </Screen>
  );
}

export function WantedStockScreen({ navigation }) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web Wanted Stock board ki mobile copy: demand post karein, sellers dhoondein.">Wanted Stock</Title>
        <FeatureList navigation={navigation} ids={["wanted-stock", "smart-alerts", "nearby-lots"]} />
      </ScrollView>
    </Screen>
  );
}

export function MyGodamScreen({ navigation }) {
  const [listings, setListings] = useState([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const data = await api.myInventory();
      setListings(data.listings || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <Screen>
      <Title subtitle="Web My Godam ki mobile copy: apne lots, price drops aur boosts.">My Godam</Title>
      <ErrorText>{error}</ErrorText>
      <FlatList contentContainerStyle={layout.content}
        data={listings}
        keyExtractor={(item) => String(item._id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={<EmptyState title="Godam khaali hai" message="Post Lot se pehla lot lagayen." />}
        renderItem={({ item }) => (
          <Card>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.muted}>{item.category} • {item.availableCartons} cartons • {money(item.askingClearancePrice)}</Text>
            <Button title="Price drop / watch" variant="secondary" onPress={() => openFeature(navigation, "price-drop")} />
          </Card>
        )}
      />
    </Screen>
  );
}

export function EngagementHubScreen({ navigation }) {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [tab, setTab] = useState("notifications");
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [nearby, setNearby] = useState([]);
  const [referral, setReferral] = useState(null);
  const [alertForm, setAlertForm] = useState({ title: "Meri Smart Alert", category: "", city: user?.city || "", area: user?.area || "", keyword: "" });
  const [referralCode, setReferralCode] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      if (tab === "notifications") setNotifications((await api.getNotifications()).notifications || []);
      if (tab === "alerts") setAlerts((await api.getSmartAlerts()).smartAlerts || []);
      if (tab === "analytics") setAnalytics((await api.getSellerAnalytics()).sellerAnalytics);
      if (tab === "map") setNearby((await api.getNearbyLots({ city: user?.city, area: user?.area })).nearbyLots || []);
      if (tab === "referrals") setReferral(await api.getMyReferrals());
    } catch (err) {
      setError(err.message);
    }
  }, [tab, user]);

  useEffect(() => { load(); }, [load]);

  const tabs = [
    { id: "notifications", label: "Notifications" },
    { id: "alerts", label: "Alerts" },
    { id: "tracking", label: "Tracking" },
    { id: "trust", label: "Trust" },
    { id: "analytics", label: "Analytics" },
    { id: "map", label: "Nearby" },
    { id: "referrals", label: "Referral" },
    { id: "language", label: "Language" },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web Engagement Hub ki mobile copy.">Engagement</Title>
        <Tabs tabs={tabs} active={tab} onChange={setTab} />
        <ErrorText>{error}</ErrorText>
        {tab === "notifications" ? notifications.map((item) => <Card key={item._id}><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.muted}>{item.message}</Text></Card>) : null}
        {tab === "alerts" ? (
          <Card>
            <Field label="Title" value={alertForm.title} onChangeText={(v) => setAlertForm({ ...alertForm, title: v })} />
            <Field label="Category" value={alertForm.category} onChangeText={(v) => setAlertForm({ ...alertForm, category: v })} />
            <Field label="City" value={alertForm.city} onChangeText={(v) => setAlertForm({ ...alertForm, city: v })} />
            <Field label="Keyword" value={alertForm.keyword} onChangeText={(v) => setAlertForm({ ...alertForm, keyword: v })} />
            <Button title="Smart Alert save karein" onPress={async () => { try { setError(""); await api.createSmartAlert(alertForm); await load(); } catch (err) { setError(err.message); } }} />
            {alerts.map((alert) => <Text key={alert._id} style={styles.muted}>{alert.title} • {alert.category || "All"} • {alert.city || "All cities"}</Text>)}
          </Card>
        ) : null}
        {tab === "tracking" ? <FeatureList navigation={navigation} ids={["deal-tracking", "incoming-deals", "outgoing-deals", "gatepass"]} /> : null}
        {tab === "trust" ? <FeatureList navigation={navigation} ids={["trust-profile", "credit-score", "zimanat-vouch"]} /> : null}
        {tab === "analytics" ? <View style={styles.stats}><StatCard label="Views" value={analytics?.totalViews ?? "-"} /><StatCard label="Bids" value={analytics?.proposalsReceived ?? "-"} /><StatCard label="Conversion" value={analytics ? `${analytics.conversionPercent}%` : "-"} /></View> : null}
        {tab === "map" ? nearby.filter((e) => e?.listing?._id).map((entry) => <Card key={entry.listing._id}><Text style={styles.cardTitle}>{entry.listing.title}</Text><Text style={styles.muted}>{entry.distanceLabel} • {entry.sellerArea}, {entry.sellerCity} • {money(entry.listing.askingClearancePrice)}</Text></Card>) : null}
        {tab === "referrals" ? (
          <Card>
            <Text style={styles.cardTitle}>Code: {referral?.referralCode || user?.referralCode || "-"}</Text>
            <Text style={styles.muted}>Points: {referral?.referralPoints || 0}</Text>
            <Field label="Referral code" value={referralCode} onChangeText={setReferralCode} />
            <Button title="Code apply karein" onPress={async () => { try { setError(""); await api.applyReferralCode(referralCode); await load(); } catch (err) { setError(err.message); } }} />
          </Card>
        ) : null}
        {tab === "language" ? <Card><Button title="English" variant={language === "en" ? "primary" : "secondary"} onPress={() => setLanguage("en")} /><Button title="Roman Urdu" variant={language === "ur" ? "primary" : "secondary"} onPress={() => setLanguage("ur")} /></Card> : null}
      </ScrollView>
    </Screen>
  );
}

export function AdminInvestorScreen({ navigation }) {
  const [tab, setTab] = useState("investor");
  const tabFeatures = {
    investor: ["admin-analytics", "investor-report"],
    kyc: ["kyc-control"],
    topups: ["admin-topups", "admin-disputes"],
    telemetry: ["system-arbitrage", "arbitrage-radar", "server-health"],
  };
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Web Admin & Investor hub ki mobile copy.">Admin & Investor</Title>
        <Tabs tabs={[{ id: "investor", label: "Investor" }, { id: "kyc", label: "KYC" }, { id: "topups", label: "Top-Ups" }, { id: "telemetry", label: "System" }]} active={tab} onChange={setTab} />
        <FeatureList navigation={navigation} ids={tabFeatures[tab]} />
      </ScrollView>
    </Screen>
  );
}


function WebFeatureScreen({ navigation, title, subtitle, ids, children }) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle={subtitle}>{title}</Title>
        {children}
        <SectionHeader title="Web features" subtitle="Web wala feature Expo mobile layout mein" />
        <FeatureList navigation={navigation} ids={ids} />
      </ScrollView>
    </Screen>
  );
}

export function AiDealAgentScreen({ navigation }) {
  return <WebFeatureScreen navigation={navigation} title="AI Deal Agent" subtitle="Web AI Deal Agent aur AI Agent Suite mobile mein" ids={["ai-deal-agent", "ai-agent-suite", "market-investigator-agent", "expiry-rescue-agent", "buyer-hunter-agent", "ai-demand-forecast", "ai-price", "ai-recommendations", "barter-ring"]} />;
}

export function ProFeaturesScreen({ navigation }) {
  return <WebFeatureScreen navigation={navigation} title="Pro Seller Tools" subtitle="Web Pro Features: inspection, bulk import, barcode, CRM, promoted lots, branches, challan" ids={["verified-inspection", "bulk-import", "barcode-stock-scan", "seller-crm", "promoted-lots", "multi-branch-staff", "digital-challan", "ai-demand-forecast"]} />;
}

export function KarachiSpecialsScreen({ navigation }) {
  return <WebFeatureScreen navigation={navigation} title="Karachi & Mandi Specials" subtitle="Web Karachi specials, mandi parcha, seasonal mela aur local deals" ids={["mandi-parcha", "seasonal-mela", "bonus-schemes", "damp-stalls", "weekly-stalls"]} />;
}

export function PakistanLocalMandiScreen({ navigation }) {
  return <WebFeatureScreen navigation={navigation} title="Pakistan Local Mandi" subtitle="Web Pakistan Local Mandi Hub mobile copy" ids={["web-mandi-hub", "mandi-parcha", "cold-chain", "godam-pallets", "standing-supply", "booker-vouch-esg", "zimanat-vouch"]} />;
}

export function EnterpriseSaasScreen({ navigation }) {
  return <WebFeatureScreen navigation={navigation} title="Enterprise SaaS & AI" subtitle="Web Enterprise SaaS, VIP sniper, AI price aur factory tools" ids={["web-ai-vip-factory", "vip-sniper", "sniper-rules", "ai-price", "ai-recommendations", "barter-ring", "factory-outlet", "erp-scanner", "murabaha", "credit-score"]} />;
}



export function GapToolsScreen({ navigation }) {
  const [tab, setTab] = useState("sale");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [claims, setClaims] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [terms, setTerms] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saleForm, setSaleForm] = useState({ listingId: "", saleMode: "All_Modes", brandProtectionMode: "Open", restrictedCities: "", acceptanceWindowHours: "48" });
  const [claimForm, setClaimForm] = useState({ listingId: "", manifestLine: "", issueType: "Quantity_Mismatch", expectedQuantity: "", observedQuantity: "" });
  const [watchForm, setWatchForm] = useState({ targetName: "", listType: "Watch", reason: "" });
  const [donationForm, setDonationForm] = useState({ listingId: "", receiverType: "Discount_Grocer", receiverName: "", cartons: "" });
  const [photoForm, setPhotoForm] = useState({ barcodeCode: "", titleHint: "", category: "" });

  const load = useCallback(async () => {
    try {
      setError("");
      if (tab === "claims") setClaims((await api.callFeature({ path: "/api/gap-features/manifest-claims" })).claims || []);
      if (tab === "watchlist") setWatchlist((await api.callFeature({ path: "/api/gap-features/watchlist" })).items || []);
      if (tab === "terms") setTerms(await api.callFeature({ path: "/api/gap-features/net-terms" }));
    } catch (err) { setError(err.message); }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const run = async (fn, ok) => {
    try { setError(""); const res = await fn(); setMessage(res.message || ok); await load(); return res; }
    catch (err) { setError(err.message); return null; }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="Sale Modes, Manifest Claims, Watchlist, Donation, Photo Draft aur Net Terms — har tool alag tab mein.">Sale Modes & Trust</Title>
        <ErrorText>{error}</ErrorText>
        {message ? <Text style={styles.muted}>{message}</Text> : null}
        <Tabs tabs={[{ id: "sale", label: "Sale Modes" }, { id: "claims", label: "Claims" }, { id: "watchlist", label: "Watchlist" }, { id: "donation", label: "Donation" }, { id: "photo", label: "Photo Draft" }, { id: "terms", label: "Net Terms" }]} active={tab} onChange={setTab} />
        {tab === "sale" ? (
          <Card>
            <Text style={styles.muted}>Listing ID, sale mode (All_Modes / Fixed_Price / Offer / Auction / Barter_Priority), brand protection aur acceptance hours set karein.</Text>
            <Field label="Listing ID" value={saleForm.listingId} onChangeText={(v) => setSaleForm({ ...saleForm, listingId: v })} />
            <Field label="Sale mode" value={saleForm.saleMode} onChangeText={(v) => setSaleForm({ ...saleForm, saleMode: v })} />
            <Field label="Brand protection" value={saleForm.brandProtectionMode} onChangeText={(v) => setSaleForm({ ...saleForm, brandProtectionMode: v })} />
            <Field label="Restricted cities" value={saleForm.restrictedCities} onChangeText={(v) => setSaleForm({ ...saleForm, restrictedCities: v })} />
            <Field label="Acceptance hours" value={saleForm.acceptanceWindowHours} onChangeText={(v) => setSaleForm({ ...saleForm, acceptanceWindowHours: v })} keyboardType="numeric" />
            <Button title="Save sale controls" onPress={() => run(() => api.callFeature({ method: "POST", path: `/api/gap-features/sale-controls/${saleForm.listingId}`, body: saleForm }), "Sale controls update ho gaye.")} />
          </Card>
        ) : null}
        {tab === "claims" ? (
          <>
            <Card>
              <Field label="Listing ID" value={claimForm.listingId} onChangeText={(v) => setClaimForm({ ...claimForm, listingId: v })} />
              <Field label="Manifest line" value={claimForm.manifestLine} onChangeText={(v) => setClaimForm({ ...claimForm, manifestLine: v })} />
              <Field label="Issue" value={claimForm.issueType} onChangeText={(v) => setClaimForm({ ...claimForm, issueType: v })} />
              <Field label="Expected qty" value={claimForm.expectedQuantity} onChangeText={(v) => setClaimForm({ ...claimForm, expectedQuantity: v })} keyboardType="numeric" />
              <Field label="Observed qty" value={claimForm.observedQuantity} onChangeText={(v) => setClaimForm({ ...claimForm, observedQuantity: v })} keyboardType="numeric" />
              <Button title="Open claim" onPress={() => run(() => api.callFeature({ method: "POST", path: "/api/gap-features/manifest-claims", body: { ...claimForm, expectedQuantity: Number(claimForm.expectedQuantity || 0), observedQuantity: Number(claimForm.observedQuantity || 0) } }), "Claim open ho gaya.")} />
            </Card>
            {claims.map((c) => <Card key={c._id}><Text style={styles.cardTitle}>{c.manifestLine}</Text><Text style={styles.muted}>{c.issueType} • Expected {c.expectedQuantity} • Observed {c.observedQuantity}</Text></Card>)}
          </>
        ) : null}
        {tab === "watchlist" ? (
          <>
            <Card>
              <Field label="Buyer/shop name" value={watchForm.targetName} onChangeText={(v) => setWatchForm({ ...watchForm, targetName: v })} />
              <Field label="List type (Trusted/Watch/Blocked)" value={watchForm.listType} onChangeText={(v) => setWatchForm({ ...watchForm, listType: v })} />
              <Field label="Reason" value={watchForm.reason} onChangeText={(v) => setWatchForm({ ...watchForm, reason: v })} />
              <Button title="Save watchlist" onPress={() => run(() => api.callFeature({ method: "POST", path: "/api/gap-features/watchlist", body: watchForm }), "Watchlist save ho gayi.")} />
            </Card>
            {watchlist.map((it) => <Card key={it._id}><Text style={styles.cardTitle}>{it.targetName}</Text><Text style={styles.muted}>{it.listType} • {it.reason || "—"}</Text></Card>)}
          </>
        ) : null}
        {tab === "donation" ? (
          <Card>
            <Text style={styles.muted}>Near-expiry stock ko discount grocer/charity ko bhejein. Expired stock donate nahi ho sakta.</Text>
            <Field label="Listing ID" value={donationForm.listingId} onChangeText={(v) => setDonationForm({ ...donationForm, listingId: v })} />
            <Field label="Receiver type" value={donationForm.receiverType} onChangeText={(v) => setDonationForm({ ...donationForm, receiverType: v })} />
            <Field label="Receiver name" value={donationForm.receiverName} onChangeText={(v) => setDonationForm({ ...donationForm, receiverName: v })} />
            <Field label="Cartons" value={donationForm.cartons} onChangeText={(v) => setDonationForm({ ...donationForm, cartons: v })} keyboardType="numeric" />
            <Button title="Create donation route" onPress={() => run(() => api.callFeature({ method: "POST", path: "/api/gap-features/donation-routes", body: { ...donationForm, cartons: Number(donationForm.cartons || 1) } }), "Donation route ban gaya.")} />
          </Card>
        ) : null}
        {tab === "photo" ? (
          <Card>
            <Field label="Barcode" value={photoForm.barcodeCode} onChangeText={(v) => setPhotoForm({ ...photoForm, barcodeCode: v })} />
            <Field label="Title hint" value={photoForm.titleHint} onChangeText={(v) => setPhotoForm({ ...photoForm, titleHint: v })} />
            <Field label="Category" value={photoForm.category} onChangeText={(v) => setPhotoForm({ ...photoForm, category: v })} />
            <Button title="Create photo draft" onPress={async () => { const r = await run(() => api.callFeature({ method: "POST", path: "/api/gap-features/photo-drafts", body: photoForm }), "Photo draft ban gaya."); if (r) setDraft(r.draft); }} />
            {draft ? <Text style={styles.muted}>{draft.suggestedTitle} • {draft.suggestedCategory}{"\n"}{draft.draftText}</Text> : null}
          </Card>
        ) : null}
        {tab === "terms" && terms ? (
          <Card>
            <Text style={styles.cardTitle}>Score: {terms.score} / 100</Text>
            <Text style={styles.muted}>{terms.eligible ? "Eligible — Murabaha / net terms review" : "Abhi eligible nahi"}</Text>
            <Text style={styles.muted}>{terms.suggestedTerms}</Text>
            <Text style={styles.muted}>{terms.note}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}


const styles = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 14 },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: "900", marginBottom: 4 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 8 },
});

export function BigFeaturesScreen() {
  const { user } = useAuth();
  const [tab, setTab] = useState("manifest");
  const [error, setError] = useState("");
  const [manifest, setManifest] = useState(null);
  const [manifestForm, setManifestForm] = useState({ listingId: "", palletType: "Mixed Pallet", manifestText: "Item name, 10, Grade_A_Sealed, 1000, Notes" });
  const [autoBidForm, setAutoBidForm] = useState({ listingId: "", maxBidPKR: "", incrementPKR: "1000" });
  const [autoBids, setAutoBids] = useState([]);
  const [freightForm, setFreightForm] = useState({ fromCity: user?.city || "", toCity: "", cartons: "10", weightKg: "", vehicleType: "Suzuki" });
  const [freightQuote, setFreightQuote] = useState(null);
  const [storefronts, setStorefronts] = useState([]);
  const [following, setFollowing] = useState([]);
  const [calendar, setCalendar] = useState({ endingSoon: [], upcoming: [] });
  const [rfqForm, setRfqForm] = useState({ demandId: "", quotePricePKR: "", cartons: "", message: "" });
  const [rfqQuotes, setRfqQuotes] = useState([]);
  const [reelForm, setReelForm] = useState({ listingId: "", mediaUrl: "", caption: "" });
  const [reels, setReels] = useState([]);
  const [liveForm, setLiveForm] = useState({ title: "", listingId: "", streamUrl: "" });
  const [liveSessions, setLiveSessions] = useState([]);
  const [savedLots, setSavedLots] = useState([]);
  const [shareText, setShareText] = useState("");

  const load = useCallback(async () => {
    try {
      setError("");
      if (tab === "autobid") setAutoBids((await api.getMyAutoBids()).autoBids || []);
      if (tab === "storefronts" || tab === "follow") setStorefronts((await api.getStorefronts()).storefronts || []);
      if (tab === "follow") setFollowing((await api.getFollowing()).following || []);
      if (tab === "calendar") setCalendar(await api.getAuctionCalendar());
      if (tab === "reels") setReels((await api.getLotReels()).reels || []);
      if (tab === "live") setLiveSessions((await api.getLiveSellingSessions()).sessions || []);
      if (tab === "saved") setSavedLots((await api.getSavedLots()).savedLots || []);
    } catch (err) {
      setError(err.message);
    }
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const runSafe = async (fn) => {
    try {
      setError("");
      await fn();
    } catch (err) {
      setError(err?.message || "Action fail ho gaya.");
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={layout.content}>
        <Title subtitle="B-Stock style tools: manifest, auto-bid, freight, storefronts aur follow shop.">Big Marketplace Features</Title>
        <Tabs tabs={[{ id: "manifest", label: "Manifest" }, { id: "autobid", label: "Auto-Bid" }, { id: "freight", label: "Freight" }, { id: "storefronts", label: "Storefronts" }, { id: "follow", label: "Follow" }, { id: "calendar", label: "Calendar" }, { id: "rfq", label: "RFQ" }, { id: "reels", label: "Reels" }, { id: "live", label: "Live" }, { id: "saved", label: "Saved" }]} active={tab} onChange={setTab} />
        <ErrorText message={error} />
        {tab === "manifest" ? (
          <Card>
            <Field label="Listing ID" value={manifestForm.listingId} onChangeText={(v) => setManifestForm({ ...manifestForm, listingId: v })} />
            <Field label="Pallet type" value={manifestForm.palletType} onChangeText={(v) => setManifestForm({ ...manifestForm, palletType: v })} />
            <Field label="Manifest lines" value={manifestForm.manifestText} onChangeText={(v) => setManifestForm({ ...manifestForm, manifestText: v })} multiline />
            <Button title="Manifest dekhein" variant="secondary" onPress={() => runSafe(async () => setManifest(await api.getManifest(manifestForm.listingId)))} />
            <Button title="Manifest save karein" onPress={() => runSafe(async () => setManifest(await api.updateManifest(manifestForm.listingId, manifestForm)))} />
            {manifest ? <Text style={styles.muted}>Total items {manifest.totalItems} • Retail {money(manifest.totalRetailValuePKR)}</Text> : null}
          </Card>
        ) : null}
        {tab === "autobid" ? (
          <Card>
            <Field label="Auction listing ID" value={autoBidForm.listingId} onChangeText={(v) => setAutoBidForm({ ...autoBidForm, listingId: v })} />
            <Field label="Max bid PKR" value={autoBidForm.maxBidPKR} onChangeText={(v) => setAutoBidForm({ ...autoBidForm, maxBidPKR: v })} keyboardType="numeric" />
            <Field label="Increment PKR" value={autoBidForm.incrementPKR} onChangeText={(v) => setAutoBidForm({ ...autoBidForm, incrementPKR: v })} keyboardType="numeric" />
            <Button title="Auto-bid set karein" onPress={() => runSafe(async () => { await api.setAutoBid(autoBidForm); await load(); })} />
            {autoBids.map((bid) => <Text key={bid._id} style={styles.muted}>{bid.listing?.title || bid.listing} • Max {money(bid.maxBidPKR)}</Text>)}
          </Card>
        ) : null}
        {tab === "freight" ? (
          <Card>
            <Field label="From city" value={freightForm.fromCity} onChangeText={(v) => setFreightForm({ ...freightForm, fromCity: v })} />
            <Field label="To city" value={freightForm.toCity} onChangeText={(v) => setFreightForm({ ...freightForm, toCity: v })} />
            <Field label="Cartons" value={freightForm.cartons} onChangeText={(v) => setFreightForm({ ...freightForm, cartons: v })} keyboardType="numeric" />
            <Field label="Vehicle" value={freightForm.vehicleType} onChangeText={(v) => setFreightForm({ ...freightForm, vehicleType: v })} />
            <Button title="Freight quote lein" onPress={() => runSafe(async () => setFreightQuote((await api.createFreightQuote(freightForm)).freightQuote))} />
            {freightQuote ? <Text style={styles.muted}>{freightQuote.distanceKm} km • Total {money(freightQuote.totalCostPKR)}</Text> : null}
          </Card>
        ) : null}
        {tab === "storefronts" || tab === "follow" ? storefronts.map((shop) => (
          <Card key={shop._id}>
            <Text style={styles.cardTitle}>{shop.officialBrandTitle || shop.shopName}</Text>
            <Text style={styles.muted}>{shop.area}, {shop.city} • {shop.activeListings} lots • {shop.followers} followers</Text>
            <Button title="Follow karein" variant="secondary" onPress={() => runSafe(async () => { await api.followShop(shop._id); await load(); })} />
          </Card>
        )) : null}
        {tab === "follow" ? <Text style={styles.muted}>Following: {following.length} shops</Text> : null}
        {tab === "calendar" ? <Card>{(calendar.endingSoon || []).map((item) => <Text key={item.listingId} style={styles.muted}>Ending soon: {item.title} • {money(item.currentHighestBidPKR)}</Text>)}{(calendar.upcoming || []).map((item) => <Text key={item.listingId} style={styles.muted}>Upcoming: {item.title}</Text>)}</Card> : null}
        {tab === "rfq" ? <Card><Field label="RFQ demand ID" value={rfqForm.demandId} onChangeText={(v) => setRfqForm({ ...rfqForm, demandId: v })} /><Field label="Quote price PKR" value={rfqForm.quotePricePKR} onChangeText={(v) => setRfqForm({ ...rfqForm, quotePricePKR: v })} keyboardType="numeric" /><Field label="Cartons" value={rfqForm.cartons} onChangeText={(v) => setRfqForm({ ...rfqForm, cartons: v })} keyboardType="numeric" /><Button title="Quote bhejein" onPress={() => runSafe(async () => { await api.createRfqQuote(rfqForm.demandId, rfqForm); setRfqQuotes((await api.getRfqQuotes(rfqForm.demandId)).quotes || []); })} />{rfqQuotes.map((quote) => <Text key={quote._id} style={styles.muted}>{money(quote.quotePricePKR)} • {quote.status}</Text>)}</Card> : null}
        {tab === "reels" ? <Card><Field label="Listing ID" value={reelForm.listingId} onChangeText={(v) => setReelForm({ ...reelForm, listingId: v })} /><Field label="Photo/video URL" value={reelForm.mediaUrl} onChangeText={(v) => setReelForm({ ...reelForm, mediaUrl: v })} /><Field label="Caption" value={reelForm.caption} onChangeText={(v) => setReelForm({ ...reelForm, caption: v })} /><Button title="Reel lagayein" onPress={() => runSafe(async () => { await api.createLotReel(reelForm); await load(); })} />{reels.map((reel) => <Text key={reel._id} style={styles.muted}>{reel.caption} • {reel.viewsCount} views</Text>)}</Card> : null}
        {tab === "live" ? <Card><Field label="Live title" value={liveForm.title} onChangeText={(v) => setLiveForm({ ...liveForm, title: v })} /><Field label="Listing ID" value={liveForm.listingId} onChangeText={(v) => setLiveForm({ ...liveForm, listingId: v })} /><Button title="Live session banayein" onPress={() => runSafe(async () => { await api.createLiveSellingSession(liveForm); await load(); })} />{liveSessions.map((session) => <Text key={session._id} style={styles.muted}>{session.title} • {session.status}</Text>)}</Card> : null}
        {tab === "saved" ? <Card>{savedLots.map((listing) => <View key={listing._id}><Text style={styles.cardTitle}>{listing.title}</Text><Button title="Share text banayein" variant="secondary" onPress={() => runSafe(async () => setShareText((await api.getShareLot(listing._id)).shareText))} /></View>)}{shareText ? <Text style={styles.muted}>{shareText}</Text> : null}</Card> : null}
      </ScrollView>
    </Screen>
  );
}
