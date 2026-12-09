import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../AuthContext";
import { Button, Card, ErrorText, Field, Screen, Title } from "../components";
import { colors, layout } from "../theme";
import { api } from "../api";

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await login(identifier.trim(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.logo}><Text style={styles.logoText}>SG</Text></View>
        <Title subtitle="Deadstock aur near-expiry lots ke liye B2B barter marketplace.">StockGo Login</Title>
        <Card>
          <Field label="Email ya phone" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" keyboardType="email-address" placeholder="shop@example.com" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />
          <ErrorText message={error} />
          <Button title="Login karein" onPress={submit} loading={loading} />
          <Button title="Naya account banayein" variant="secondary" onPress={() => navigation.navigate("Signup")} />
        </Card>
        <Text style={styles.apiText}>Backend: {api.baseUrl}</Text>
      </ScrollView>
    </Screen>
  );
}

export function SignupScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    ownerName: "",
    shopName: "",
    email: "",
    phone: "",
    password: "",
    shopCategory: "Grocery_FMCG",
    city: "",
    area: "",
    fullAddress: "",
    accountType: "verified_shopkeeper",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      await register(form);
      Alert.alert("StockGo", "Account ban gaya hai. KYC status account screen par check karein.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Title subtitle="Shopkeeper account banayein.">StockGo Signup</Title>
        <Card>
          <Field label="Owner name" value={form.ownerName} onChangeText={set("ownerName")} placeholder="Owner ka naam" />
          <Field label="Shop name" value={form.shopName} onChangeText={set("shopName")} placeholder="Dukan / company ka naam" />
          <Field label="Email" value={form.email} onChangeText={set("email")} autoCapitalize="none" keyboardType="email-address" placeholder="shop@example.com" />
          <Field label="Phone" value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" placeholder="03xx xxxxxxx" />
          <Field label="Password" value={form.password} onChangeText={setPasswordSafe(set)} secureTextEntry placeholder="Strong password" />
          <Field label="Shop category" value={form.shopCategory} onChangeText={set("shopCategory")} placeholder="Grocery_FMCG, Medical, Cosmetics, Garments, Electronics" />
          <Field label="City" value={form.city} onChangeText={set("city")} placeholder="Karachi" />
          <Field label="Area" value={form.area} onChangeText={set("area")} placeholder="Saddar" />
          <Field label="Full address" value={form.fullAddress} onChangeText={set("fullAddress")} placeholder="Shop address" />
          <ErrorText message={error} />
          <Button title="Signup karein" onPress={submit} loading={loading} />
          <Button title="Login par wapas" variant="secondary" onPress={() => navigation.goBack()} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const setPasswordSafe = (set) => set("password");

const styles = StyleSheet.create({
  content: layout.content,
  logo: { width: 58, height: 58, borderRadius: 18, backgroundColor: colors.emerald, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  logoText: { color: "#fff", fontSize: 20, fontWeight: "900" },
  apiText: { color: colors.muted, fontSize: 11, textAlign: "center", marginTop: 8 },
});
