import React, { useCallback, useEffect, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { Button, Card, Chip, EmptyState, ErrorText, Field, Screen, Title } from "../components";
import { colors, layout, money } from "../theme";

export default function MarketplaceScreen({ navigation }) {
  const [lots, setLots] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api.marketplaceFeed({ search, category });
      setLots(data.listings || data.lots || data.feed || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, category]);

  useEffect(() => {
    load();
  }, [load]);

  const categories = [
    { value: "", label: "All" },
    { value: "Grocery_FMCG", label: "Grocery" },
    { value: "Medical", label: "Medical" },
    { value: "Cosmetics", label: "Cosmetics" },
    { value: "Garments", label: "Garments" },
    { value: "Electronics", label: "Electronics" },
  ];

  const renderLot = ({ item }) => {
    const image = Array.isArray(item.liveBatchImages) ? item.liveBatchImages[0] : item.image;
    return (
      <Pressable onPress={() => navigation.navigate("LotDetail", { lot: item })}>
        <Card style={styles.lotCard}>
          {image ? <Image source={{ uri: image }} style={styles.image} /> : null}
          <View style={styles.row}>
            <Chip>{item.category || "General"}</Chip>
            <Chip tone="amber">{item.urgencyBadge || item.stockType || "Live"}</Chip>
          </View>
          <Text style={styles.lotTitle}>{item.title}</Text>
          <Text style={styles.meta}>{item.availableCartons || item.totalCartons || 0} cartons • Batch {item.batchNumber || "-"}</Text>
          <Text style={styles.price}>{money(item.askingClearancePrice)}</Text>
          <Text style={styles.meta}>Wholesale: {money(item.originalWholesaleValue)}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaPill}>{Array.isArray(item.manifestItems) && item.manifestItems.length ? "Manifest" : item.palletType || "Pallet lot"}</Text>
            <Text style={styles.metaPill}>{item.acceptsBarter ? "Barter open" : "Cash deal"}</Text>
            <Text style={styles.metaPill}>Cash spot par</Text>
          </View>
        </Card>
      </Pressable>
    );
  };

  return (
    <Screen>
      <FlatList
        data={lots}
        keyExtractor={(item) => String(item._id || item.id)}
        renderItem={renderLot}
        contentContainerStyle={[layout.content, styles.list]}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListHeaderComponent={
          <View>
            <View style={styles.marketHero}>
              <Text style={styles.marketHeroKicker}>GLOBAL B2B MARKETPLACE</Text>
              <Text style={styles.marketHeroTitle}>Verified surplus lots, manifest ke saath.</Text>
              <Text style={styles.marketHeroText}>Expiry, condition, location aur discount dekh kar bid ya barter karein.</Text>
            </View>
            <Title subtitle="Live deadstock aur near-expiry lots search karein.">Marketplace</Title>
            <View style={styles.categoryChips}>
              {categories.map((cat) => (
                <Pressable key={cat.label} onPress={() => setCategory(cat.value)} style={[styles.categoryChip, category === cat.value && styles.categoryChipActive]}>
                  <Text style={[styles.categoryChipText, category === cat.value && styles.categoryChipTextActive]}>{cat.label}</Text>
                </Pressable>
              ))}
            </View>
            <Field label="Search" value={search} onChangeText={setSearch} placeholder="Lot, brand, batch ya mandi" />
            <Field label="Category" value={category} onChangeText={setCategory} placeholder="Grocery_FMCG, Medical, Cosmetics, Garments, Electronics" />
            <Button title="Search karein" onPress={load} loading={loading} />
            <ErrorText message={error} />
          </View>
        }
        ListEmptyComponent={!loading ? <EmptyState title="Koi lot nahi mila" message="Search change karke dobara try karein ya backend par lots post karein." /> : null}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 12, paddingBottom: 24 },
  lotCard: { padding: 14, borderRadius: 26 },
  image: { width: "100%", height: 170, borderRadius: 20, marginBottom: 12, backgroundColor: "#e2e8f0" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  lotTitle: { color: colors.ink, fontSize: 17, fontWeight: "900", marginTop: 10 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 4 },
  price: { color: colors.emerald, fontSize: 20, fontWeight: "900", marginTop: 8 },
  marketHero: { backgroundColor: colors.navy, borderRadius: 26, padding: 18, marginBottom: 16 },
  marketHeroKicker: { color: "#93c5fd", fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  marketHeroTitle: { color: "#fff", fontSize: 26, fontWeight: "900", marginTop: 8, lineHeight: 30 },
  marketHeroText: { color: "#dbeafe", fontSize: 13, lineHeight: 19, marginTop: 6 },
  categoryChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  categoryChip: { borderWidth: 1, borderColor: "#bfdbfe", backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  categoryChipActive: { backgroundColor: colors.emerald, borderColor: colors.emerald },
  categoryChipText: { color: colors.blue, fontSize: 12, fontWeight: "900" },
  categoryChipTextActive: { color: "#fff" },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 },
  metaPill: { backgroundColor: colors.blueLight, color: colors.blue, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 5, fontSize: 11, fontWeight: "900", overflow: "hidden" },
});
