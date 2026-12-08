import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Button, Card, Chip, ErrorText, Field, Screen, Title } from "../components";
import { colors, layout, money, roleLabel } from "../theme";

export default function AccountScreen() {
  const { user, logout, refreshUser } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [code, setCode] = useState("");
  const [scanResult, setScanResult] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const scanCode = async (value) => {
    const scannedCode = String(value || code).trim();
    if (!scannedCode) {
      setError("Pehle code scan karein ya likhein.");
      return;
    }
    setError("");
    setScanResult("");
    setLoading(true);
    try {
      const data = await api.scanQr(scannedCode);
      setScanResult(data.message || "Scan complete ho gaya.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openScanner = async () => {
    setError("");
    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) {
        setError("Camera permission nahi mili. Phone settings se StockGo ko camera access dein.");
        return;
      }
    }
    setScannerOpen(true);
  };

  const handleBarcode = ({ data }) => {
    setScannerOpen(false);
    setCode(data);
    scanCode(data);
  };

  const refresh = async () => {
    setError("");
    setLoading(true);
    try {
      await refreshUser();
      Alert.alert("StockGo", "Account refresh ho gaya.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Title subtitle="Role, Gmail/email, KYC aur wallet summary.">Account</Title>
        <Card>
          <Chip>{roleLabel(user?.role)}</Chip>
          <Text style={styles.shop}>{user?.shopName || "StockGo Shop"}</Text>
          <Text style={styles.meta}>{user?.ownerName || "Owner"}</Text>
          <Text style={styles.meta}>{user?.email || "Email not added"}</Text>
          <Text style={styles.meta}>{user?.phone || "Phone not added"}</Text>
          <Text style={styles.meta}>KYC: {user?.kycStatus || "Pending"}</Text>
          <Text style={styles.meta}>Wallet: {money(user?.walletBalance)}</Text>
          <Button title="Account refresh karein" variant="secondary" onPress={refresh} loading={loading} />
          <Button title="Logout" variant="danger" onPress={logout} />
        </Card>
        <Card>
          <Text style={styles.sectionTitle}>QR / batch scan</Text>
          <Text style={styles.meta}>Camera se gate-pass ya batch QR scan karein. Code likh kar bhi verify ho sakta hai.</Text>
          {scannerOpen ? (
            <View style={styles.scannerWrap}>
              <CameraView style={styles.camera} facing="back" onBarcodeScanned={handleBarcode} barcodeScannerSettings={{ barcodeTypes: ["qr", "ean13", "code128", "code39"] }} />
              <Button title="Scanner band karein" variant="secondary" onPress={() => setScannerOpen(false)} />
            </View>
          ) : (
            <Button title="Camera scanner kholen" variant="secondary" onPress={openScanner} />
          )}
          <Field label="Scanned code" value={code} onChangeText={setCode} autoCapitalize="characters" placeholder="SG-GP-... ya batch number" />
          <Button title="Code verify karein" onPress={() => scanCode()} loading={loading} />
          {scanResult ? <Text style={styles.success}>{scanResult}</Text> : null}
          <ErrorText message={error} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
  shop: { color: colors.ink, fontSize: 22, fontWeight: "900", marginTop: 12 },
  meta: { color: colors.muted, fontSize: 13, marginTop: 5 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "900", marginBottom: 8 },
  success: { color: colors.emerald, fontSize: 13, fontWeight: "800", marginTop: 10, lineHeight: 18 },
  scannerWrap: { marginTop: 10, marginBottom: 10 },
  camera: { width: "100%", height: 280, borderRadius: 18, overflow: "hidden", marginBottom: 10 },
});
