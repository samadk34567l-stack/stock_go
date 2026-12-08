import React, { useEffect, useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { api } from "../api";
import { Button, Card, Chip, ErrorText, Field, Screen, Title } from "../components";
import { colors, layout, money } from "../theme";

export default function LotDetailScreen({ route }) {
  const lot = route.params?.lot || {};
  const [cartons, setCartons] = useState(String(Math.min(5, lot.availableCartons || lot.totalCartons || 1)));
  const [cash, setCash] = useState(String(lot.askingClearancePrice || ""));
  const [myLots, setMyLots] = useState([]);
  const [barterLotId, setBarterLotId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const image = Array.isArray(lot.liveBatchImages) ? lot.liveBatchImages[0] : lot.image;

  useEffect(() => {
    api.myInventory().then((data) => {
      const inventory = data.listings || data.inventory || data.myListings || [];
      setMyLots(inventory);
      if (inventory[0]?._id) setBarterLotId(String(inventory[0]._id));
    }).catch(() => {});
  }, []);

  const submitCash = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api.cashBid({
        targetListingId: lot._id,
        requestedCartons: Number(cartons),
        offeredCashAmount: Number(cash),
      });
      Alert.alert("StockGo", data.message || "Cash bid bhej di gayi hai.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submitBarter = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await api.barterSwap({
        targetListingId: lot._id,
        barterOfferedListingId: barterLotId,
        requestedCartons: Number(cartons),
      });
      Alert.alert("StockGo", data.message || "Barter offer bhej di gayi hai.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Title subtitle={`${lot.category || "General"} • Batch ${lot.batchNumber || "-"}`}>{lot.title || "Lot Detail"}</Title>
        <Card>
          {image ? <Image source={{ uri: image }} style={styles.image} /> : null}
          <View style={styles.row}><Chip>{lot.stockType || "Stock"}</Chip><Chip tone="amber">{lot.urgencyBadge || "Live"}</Chip></View>
          <Text style={styles.price}>{money(lot.askingClearancePrice)}</Text>
          <Text style={styles.meta}>Wholesale value: {money(lot.originalWholesaleValue)}</Text>
          <Text style={styles.meta}>Available cartons: {lot.availableCartons || lot.totalCartons || 0}</Text>
          <Text style={styles.meta}>Expiry: {lot.expiryDate ? String(lot.expiryDate).slice(0, 10) : "Not set"}</Text>
          <Text style={styles.meta}>Seller: {lot.seller?.shopName || lot.seller?.ownerName || "StockGo seller"}</Text>
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Cash bid</Text>
          <Field label="Requested cartons" value={cartons} onChangeText={setCartons} keyboardType="number-pad" />
          <Field label="Offered cash amount" value={cash} onChangeText={setCash} keyboardType="number-pad" />
          <Button title="Cash bid bhejein" onPress={submitCash} loading={loading} />
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>Barter offer</Text>
          <Text style={styles.meta}>Apne lot ki ID yahan rakhein. Neeche apke lots ki IDs bhi dikhengi.</Text>
          <Field label="Barter offered listing ID" value={barterLotId} onChangeText={setBarterLotId} autoCapitalize="none" />
          {myLots.slice(0, 3).map((item) => (
            <Text key={item._id} style={styles.idText}>{item.title}: {item._id}</Text>
          ))}
          <Button title="Barter offer bhejein" variant="secondary" onPress={submitBarter} loading={loading} />
          <ErrorText message={error} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
  image: { width: "100%", height: 190, borderRadius: 16, marginBottom: 12, backgroundColor: "#e2e8f0" },
  row: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  price: { color: colors.emerald, fontSize: 24, fontWeight: "900", marginTop: 12 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 6, lineHeight: 18 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "900", marginBottom: 10 },
  idText: { color: colors.muted, fontSize: 11, marginTop: 4 },
});
