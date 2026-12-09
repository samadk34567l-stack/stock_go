import React, { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform, useWindowDimensions } from "react-native";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Button, Card, Chip, FeatureRow, Screen, SectionHeader, StatCard, Title } from "../components";
import { WORK_AREA_GROUPS } from "../features";
import { useLanguage } from "../LanguageContext";
import { colors, getResponsiveLayout, layout, money, roleLabel } from "../theme";

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [bootstrap, setBootstrap] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);

  const load = useCallback(async () => {
    try {
      const data = await api.bootstrap();
      setBootstrap(data.mobileBootstrap || data);
    } catch {
      setBootstrap(null);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const registerPushToken = useCallback(async () => {
    try {
      const permission = await Notifications.requestPermissionsAsync();
      if (!permission.granted) return;
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      const token = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
      await api.registerDevice({ expoPushToken: token.data, platform: Platform.OS === "ios" ? "ios" : "android", appVersion: "1.0.0", deviceModel: "React_Native_Mobile" });
    } catch {
      // Push token registration is best-effort; in-app notifications still work.
    }
  }, []);

  useEffect(() => { load(); registerPushToken(); }, [load, registerPushToken]);

  const profile = bootstrap?.shopProfile || user || {};
  const openFeature = (featureId) => navigation.navigate("More", { screen: "FeatureDetail", params: { featureId } });
  const openGroup = (groupId) => navigation.navigate("More", { screen: "WorkAreas", params: { groupId } });

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
        <View style={[styles.hero, { padding: responsive.heroPadding }]}>
          <Chip>{roleLabel(user?.role)}</Chip>
          <Text style={[styles.heroTitle, { fontSize: responsive.heroTitleSize }]}>{profile.shopName || user?.shopName || "StockGo"}</Text>
          <Text style={styles.heroText}>{user?.email || "Email"} • KYC {profile.kycStatus || user?.kycStatus || "Pending"}</Text>
          <Text style={styles.heroText}>Verified surplus, near-expiry aur barter lots ek hi jagah. Maal dekh kar cash spot par, wallet se sirf 1% + 1% commission.</Text>
          <View style={styles.globalStrip}>
            <Text style={styles.globalPill}>Manifest lots</Text>
            <Text style={styles.globalPill}>Auction calendar</Text>
            <Text style={styles.globalPill}>RFQ quotes</Text>
            <Text style={styles.globalPill}>Cash spot par</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <StatCard label="Wallet" value={money(profile.walletBalancePKR || user?.walletBalance)} />
          <StatCard label="Gate passes" value={String(bootstrap?.activeGatePassesCount || 0)} />
          <StatCard label="Alerts" value={String(bootstrap?.unreadBellNotificationsCount || 0)} />
          <StatCard label="Live lots" value={String(bootstrap?.homeFeedListings?.length || 0)} />
        </View>

        <SectionHeader title="Global marketplace tools" subtitle="Bari B2B apps jaisi sourcing power" />
        <FeatureRow icon="AC" title="Auction Calendar" subtitle="Ending soon aur upcoming auctions" onPress={() => navigation.navigate("More", { screen: "BigFeatures" })} />
        <FeatureRow icon="PM" title="Pallet Manifest" subtitle="Pallet items, quantity aur condition" onPress={() => navigation.navigate("More", { screen: "BigFeatures" })} />
        <FeatureRow icon="RFQ" title="RFQ Quotes" subtitle="Buyer demand par seller quotes" onPress={() => navigation.navigate("More", { screen: "BigFeatures" })} />
        <FeatureRow icon="LS" title="Live Selling" subtitle="Seller live sessions aur reels" onPress={() => navigation.navigate("More", { screen: "BigFeatures" })} />
        <FeatureRow icon="AS" title="AI Agent Suite" subtitle="Market investigator, expiry rescue aur buyer hunter" onPress={() => navigation.navigate("More", { screen: "AiDealAgent" })} />
        <FeatureRow icon="PRO" title="Pro Seller Tools" subtitle="Inspection, bulk import, barcode aur CRM" onPress={() => navigation.navigate("More", { screen: "ProFeatures" })} />
        <FeatureRow icon="ES" title="Enterprise SaaS & AI" subtitle="VIP, AI price, ERP aur factory tools" onPress={() => navigation.navigate("More", { screen: "EnterpriseSaas" })} />
        <FeatureRow icon="KS" title="Karachi Specials" subtitle="Karachi aur mandi specials" onPress={() => navigation.navigate("More", { screen: "KarachiSpecials" })} />
        <FeatureRow icon="PM" title="Pakistan Local Mandi" subtitle="Local mandi, cold-chain aur booker tools" onPress={() => navigation.navigate("More", { screen: "PakistanLocalMandi" })} />
        <FeatureRow icon="ST" title="Sale Modes & Trust" subtitle="Sale modes, claims, watchlist, donation aur net terms" onPress={() => navigation.navigate("More", { screen: "GapTools" })} />

        <SectionHeader title="Quick actions" subtitle="Roz ke important kaam ek tap par" />
        <FeatureRow icon="PL" title="Post a Lot" subtitle="Naya deadstock ya near-expiry lot lagayein" onPress={() => navigation.navigate("More", { screen: "PostLot" })} />
        <FeatureRow icon="LM" title="Live Marketplace" subtitle="Lots search aur bid/barter karein" onPress={() => navigation.navigate("Market")} />
        {user?.role === "admin" ? (
          <FeatureRow icon="AD" title="Admin Control" subtitle="KYC, top-ups aur disputes manage karein" onPress={() => navigation.navigate("Admin")} />
        ) : (
          <>
            <FeatureRow icon="DE" title="Deals" subtitle="Incoming aur outgoing proposals" onPress={() => navigation.navigate("Deals")} />
            <FeatureRow icon="WL" title="Wallet" subtitle="Balance, top-up aur Pro plan" onPress={() => navigation.navigate("Wallet")} />
          </>
        )}
        <FeatureRow icon="QR" title="QR Scanner" subtitle="Gate-pass ya batch code verify karein" onPress={() => openFeature("qr-scan")} />
        <FeatureRow icon="TD" title="Trader Dashboard" subtitle="Web dashboard ki mobile copy" onPress={() => navigation.navigate("More", { screen: "TraderDashboard" })} />
        <FeatureRow icon="MH" title="Mandi Hub" subtitle="Web Mandi Hub ki mobile copy" onPress={() => navigation.navigate("More", { screen: "MandiHub" })} />
        <FeatureRow icon="EH" title="Engagement Hub" subtitle="Web engagement hub ki mobile copy" onPress={() => navigation.navigate("More", { screen: "EngagementHub" })} />
        <FeatureRow icon="PN" title={t("notifications")} subtitle="New lot, bid, price drop aur deal alerts" onPress={() => openFeature("push-notifications")} />
        <FeatureRow icon="MAP" title={t("nearby")} subtitle="City/area ke qareeb lots" onPress={() => openFeature("nearby-lots")} />
        <FeatureRow icon="TP" title={t("trust")} subtitle="Verified badge, ratings aur completed deals" onPress={() => openFeature("trust-profile")} />
        <FeatureRow icon="LANG" title={t("language")} subtitle={language === "ur" ? "Roman Urdu active hai" : "English active hai"} onPress={() => setLanguage(language === "en" ? "ur" : "en")} />

        <SectionHeader title="Work areas" subtitle="Web ki tarah har feature apni jagah par" />
        {WORK_AREA_GROUPS.filter((group) => !group.adminOnly || user?.role === "admin").map((group) => (
          <FeatureRow key={group.id} icon={group.title.slice(0, 2).toUpperCase()} title={group.title} subtitle={group.subtitle} onPress={() => openGroup(group.id)} />
        ))}

        <Card>
          <Text style={styles.cardTitle}>Backend connection</Text>
          <Text style={styles.cardText}>{api.baseUrl}</Text>
          <Button title="Home data refresh karein" variant="secondary" onPress={load} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
  hero: { backgroundColor: colors.navy, borderWidth: 1, borderColor: "#a7f3d0", borderRadius: 24, padding: 18, marginBottom: 14 },
  heroTitle: { color: "#fff", fontSize: 28, fontWeight: "900", marginTop: 12 },
  heroText: { color: "#dbeafe", fontSize: 13, lineHeight: 18, marginTop: 6 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 8 },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: "900" },
  cardText: { color: colors.muted, fontSize: 12, marginTop: 5 },
  globalStrip: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  globalPill: { backgroundColor: "rgba(255,255,255,0.16)", color: "#fff", borderWidth: 1, borderColor: "rgba(255,255,255,0.24)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, fontWeight: "900", overflow: "hidden" },
});
