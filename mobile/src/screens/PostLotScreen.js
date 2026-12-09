import React, { useState } from "react";
import { Alert, Image, ScrollView, StyleSheet, Text } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { api } from "../api";
import { Button, Card, ErrorText, Field, Screen, Title } from "../components";
import { colors, layout } from "../theme";

export default function PostLotScreen() {
  const [form, setForm] = useState({
    title: "",
    category: "Grocery_FMCG",
    stockType: "Near_Expiry",
    conditionGrade: "Grade_A_Sealed",
    batchNumber: "",
    expiryDate: "2027-01-19",
    totalCartons: "10",
    originalWholesaleValue: "30000",
    askingClearancePrice: "24000",
    allowPartialLot: "true",
    minOrderCartons: "1",
    acceptsBarter: "true",
    preferredBarterNotes: "",
  });
  const [imageUri, setImageUri] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const pickFromGallery = async () => {
    setError("");
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Gallery permission nahi mili. Phone settings se StockGo ko photo access dein.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.75 });
    if (!result.canceled && result.assets?.[0]?.uri) setImageUri(result.assets[0].uri);
  };

  const takePhoto = async () => {
    setError("");
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setError("Camera permission nahi mili. Phone settings se StockGo ko camera access dein.");
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.75 });
    if (!result.canceled && result.assets?.[0]?.uri) setImageUri(result.assets[0].uri);
  };

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      const payload = { ...form };
      if (imageUri) {
        const upload = await api.uploadImageUri(imageUri);
        const imageUrl = upload.imageUrl || upload.url || upload.secure_url;
        if (imageUrl) payload.liveBatchImages = imageUrl;
      }
      const data = await api.createListing(payload);
      Alert.alert("StockGo", data.message || "Lot post ho gaya hai.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Title subtitle="Deadstock ya near-expiry lot marketplace par lagayein.">Post a Lot</Title>
        <Card>
          <Field label="Title" value={form.title} onChangeText={set("title")} placeholder="Near-expiry biscuits lot" />
          <Field label="Category" value={form.category} onChangeText={set("category")} placeholder="Grocery_FMCG, Medical, Cosmetics, Garments, Electronics" />
          <Field label="Stock type" value={form.stockType} onChangeText={set("stockType")} placeholder="Near_Expiry ya Dead_Stock" />
          <Field label="Condition grade" value={form.conditionGrade} onChangeText={set("conditionGrade")} placeholder="Grade_A_Sealed / Grade_B_Minor_Box_Damage / Grade_C_Factory_Defect_OpenBox" />
          <Field label="Batch number" value={form.batchNumber} onChangeText={set("batchNumber")} placeholder="BATCH-001" />
          <Field label="Expiry date" value={form.expiryDate} onChangeText={set("expiryDate")} placeholder="YYYY-MM-DD" />
          <Field label="Total cartons" value={form.totalCartons} onChangeText={set("totalCartons")} keyboardType="number-pad" />
          <Field label="Original wholesale value" value={form.originalWholesaleValue} onChangeText={set("originalWholesaleValue")} keyboardType="number-pad" />
          <Field label="Asking clearance price" value={form.askingClearancePrice} onChangeText={set("askingClearancePrice")} keyboardType="number-pad" />
          <Field label="Barter notes" value={form.preferredBarterNotes} onChangeText={set("preferredBarterNotes")} placeholder="Barter mein kya chahiye?" />
          {imageUri ? <Image source={{ uri: imageUri }} style={styles.preview} /> : null}
          <Button title="Camera se photo lein" variant="secondary" onPress={takePhoto} />
          <Button title="Gallery se photo choose karein" variant="secondary" onPress={pickFromGallery} />
          <Text style={styles.note}>Photo select ho to lot post karte waqt pehle upload hogi, phir lot ke sath lagegi.</Text>
          <ErrorText message={error} />
          <Button title="Lot post karein" onPress={submit} loading={loading} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
  note: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  preview: { width: "100%", height: 180, borderRadius: 16, marginBottom: 10, backgroundColor: colors.emeraldLight },
});
