import React, { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { api } from "../api";
import { Button, Card, EmptyState, ErrorText, Field, Screen, Title } from "../components";
import { colors, layout, money } from "../theme";

export default function WalletScreen() {
  const [ledger, setLedger] = useState([]);
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState("5000");
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api.walletLedger();
      setLedger(data.transactions || data.ledger || []);
      setBalance(data.walletBalance || data.user?.walletBalance || data.balance || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const submitTopup = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api.walletTopup({
        amount: Number(amount),
        paymentMethod: "JazzCash_Raast_Receipt",
        receiptProofImage: receipt,
      });
      Alert.alert("StockGo", data.message || "Top-up receipt submit ho gayi.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const subscribe = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api.subscribePro();
      Alert.alert("StockGo", data.message || "Pro plan activate ho gaya.");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>
        <Title subtitle="Wallet balance, top-up receipt aur Pro plan yahan manage karein.">Wallet</Title>
        <Card style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Wallet balance</Text>
          <Text style={styles.balance}>{money(balance)}</Text>
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>JazzCash / Raast top-up</Text>
          <Field label="Amount" value={amount} onChangeText={setAmount} keyboardType="number-pad" />
          <Field label="Receipt image URL" value={receipt} onChangeText={setReceipt} autoCapitalize="none" placeholder="Receipt photo ka URL" />
          <Button title="Top-up receipt bhejein" onPress={submitTopup} loading={loading} />
          <Button title="Pro plan subscribe karein" variant="secondary" onPress={subscribe} loading={loading} />
          <ErrorText message={error} />
        </Card>
        <Text style={styles.sectionTitle}>Recent ledger</Text>
        <FlatList contentContainerStyle={layout.content}
          data={ledger}
          keyExtractor={(item, index) => String(item._id || index)}
          renderItem={({ item }) => (
            <Card>
              <Text style={styles.txTitle}>{item.type || "Transaction"}</Text>
              <Text style={styles.meta}>{item.status || "Completed"} • {money(item.amount)}</Text>
            </Card>
          )}
          ListEmptyComponent={!loading ? <EmptyState title="Ledger empty hai" message="Top-up ya deal ke baad transactions yahan dikhengi." /> : null}
          scrollEnabled={false}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
  balanceCard: { backgroundColor: colors.emeraldLight, borderColor: "#a7f3d0" },
  balanceLabel: { color: colors.muted, fontSize: 12, fontWeight: "800" },
  balance: { color: colors.emerald, fontSize: 28, fontWeight: "900", marginTop: 4 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "900", marginBottom: 10, marginTop: 8 },
  txTitle: { color: colors.ink, fontSize: 15, fontWeight: "900" },
  meta: { color: colors.muted, fontSize: 12, marginTop: 4 },
});
