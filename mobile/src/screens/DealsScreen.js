import React, { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { Button, Card, Chip, EmptyState, ErrorText, Screen, Title } from "../components";
import { colors, layout, money } from "../theme";

export default function DealsScreen() {
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const [inc, out] = await Promise.all([api.incomingProposals(), api.outgoingProposals()]);
      setIncoming(inc.proposals || inc.incomingProposals || []);
      setOutgoing(out.proposals || out.outgoingProposals || []);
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

  const renderIncoming = ({ item }) => (
    <Card>
      <View style={styles.row}><Chip>Incoming</Chip><Chip tone="amber">{item.status || "Pending"}</Chip></View>
      <Text style={styles.title}>{item.targetListing?.title || "Lot proposal"}</Text>
      <Text style={styles.meta}>Buyer: {item.buyer?.shopName || item.buyer?.ownerName || "Buyer"}</Text>
      <Text style={styles.meta}>Cartons: {item.requestedCartons || 0} • Offer: {money(item.offeredCashAmount)}</Text>
      <Button title="Accept karein" onPress={() => act(() => api.sellerRespond(item._id, { action: "Accepted" }), "Proposal accept ho gayi.")} />
      <Button title="Reject karein" variant="danger" onPress={() => act(() => api.sellerRespond(item._id, { action: "Rejected" }), "Proposal reject ho gayi.")} />
    </Card>
  );

  const renderOutgoing = ({ item }) => (
    <Card>
      <View style={styles.row}><Chip>Outgoing</Chip><Chip tone="amber">{item.status || "Pending"}</Chip></View>
      <Text style={styles.title}>{item.targetListing?.title || "Lot proposal"}</Text>
      <Text style={styles.meta}>Seller: {item.seller?.shopName || item.seller?.ownerName || "Seller"}</Text>
      <Text style={styles.meta}>Cartons: {item.requestedCartons || 0} • Offer: {money(item.offeredCashAmount)}</Text>
      <Button title="Withdraw karein" variant="secondary" onPress={() => act(() => api.withdrawProposal(item._id), "Proposal withdraw ho gayi.")} />
    </Card>
  );

  return (
    <Screen>
      <Title subtitle="Cash bids, barter offers aur deal responses yahan manage karein.">Deals</Title>
      <ErrorText message={error} />
      <FlatList
        data={[...incoming.map((item) => ({ ...item, _kind: "incoming" })), ...outgoing.map((item) => ({ ...item, _kind: "outgoing" }))]}
        keyExtractor={(item) => `${item._kind}-${item._id}`}
        renderItem={({ item }) => (item._kind === "incoming" ? renderIncoming({ item }) : renderOutgoing({ item }))}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={!loading ? <EmptyState title="Abhi koi deal nahi" message="Marketplace se lot par bid ya barter offer bhejein." /> : null}
        contentContainerStyle={[layout.content, styles.list]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: 24 },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  title: { color: colors.ink, fontSize: 16, fontWeight: "900", marginTop: 10 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 5 },
});
