import React, { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { Button, Card, Chip, EmptyState, ErrorText, Screen, Title } from "../components";
import { colors, layout, money } from "../theme";

export default function AdminScreen() {
  const [shops, setShops] = useState([]);
  const [topUps, setTopUps] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [kyc, top, disp] = await Promise.all([
        api.kycList("Pending"),
        api.pendingTopUps(),
        api.disputes(),
      ]);
      setShops(kyc.shops || []);
      setTopUps(top.pendingTopUps || []);
      setDisputes(disp.disputes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (fn, success) => {
    setError("");
    try {
      const data = await fn();
      Alert.alert("StockGo", data.message || success);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const sections = [
    ...shops.map((item) => ({ ...item, _kind: "kyc" })),
    ...topUps.map((item) => ({ ...item, _kind: "topup" })),
    ...disputes.map((item) => ({ ...item, _kind: "dispute" })),
  ];

  const renderItem = ({ item }) => {
    if (item._kind === "kyc") {
      return (
        <Card>
          <Chip>KYC Pending</Chip>
          <Text style={styles.title}>{item.shopName} ({item.ownerName})</Text>
          <Text style={styles.meta}>{item.phone} • {item.email}</Text>
          <Button title="Approve shop" onPress={() => act(() => api.verifyKyc(item._id, { kycStatus: "Approved", role: "verified_shopkeeper", hasDrugLicense: item.hasDrugLicense }), "KYC approve ho gayi.")} />
        </Card>
      );
    }
    if (item._kind === "topup") {
      return (
        <Card>
          <Chip tone="amber">Top-up</Chip>
          <Text style={styles.title}>{item.user?.shopName || "Shop"} • {money(item.amount)}</Text>
          <Text style={styles.meta}>{item.user?.phone || "Phone"}</Text>
          <Button title="Approve top-up" onPress={() => act(() => api.reviewTopUp(item._id, "Approved_Completed"), "Top-up approve ho gaya.")} />
          <Button title="Reject top-up" variant="danger" onPress={() => act(() => api.reviewTopUp(item._id, "Rejected"), "Top-up reject ho gaya.")} />
        </Card>
      );
    }
    return (
      <Card>
        <Chip tone="red">Dispute</Chip>
        <Text style={styles.title}>{item.targetListing?.title || "Dispute"}</Text>
        <Text style={styles.meta}>Seller: {item.seller?.shopName || "Seller"}</Text>
        <Button title="Uphold buyer claim" onPress={() => act(() => api.resolveDispute(item._id, "Uphold_Buyer_Claim"), "Dispute resolve ho gaya.")} />
        <Button title="Overturn false claim" variant="secondary" onPress={() => act(() => api.resolveDispute(item._id, "Overturn_False_Claim"), "Dispute resolve ho gaya.")} />
      </Card>
    );
  };

  return (
    <Screen>
      <Title subtitle="Admin role ke liye KYC, top-up aur dispute actions.">Admin</Title>
      <ErrorText message={error} />
      <FlatList
        data={sections}
        keyExtractor={(item) => `${item._kind}-${item._id}`}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={!loading ? <EmptyState title="Admin queue empty hai" message="Pending KYC, top-up ya dispute aane par yahan dikhega." /> : null}
        contentContainerStyle={[layout.content, styles.list]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: 24 },
  title: { color: colors.ink, fontSize: 16, fontWeight: "900", marginTop: 10 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 5 },
});
