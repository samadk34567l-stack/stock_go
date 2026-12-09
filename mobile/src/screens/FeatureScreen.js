import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Audio } from "expo-av";
import { api, callFeature } from "../api";
import { Button, Card, Chip, EmptyState, ErrorText, Field, Screen, StatCard, Title } from "../components";
import { getFeature } from "../features";
import { colors, layout, money } from "../theme";

const allFields = (feature) => [
  ...(feature.load?.fields || []),
  ...(feature.action?.fields || []),
];

const initialValues = (feature) => {
  const values = {};
  allFields(feature).forEach((field) => {
    values[field.key] = field.placeholder && ["24", "1000", "5", "1"].includes(field.placeholder) ? field.placeholder : "";
  });
  return values;
};

const buildPath = (path, values, fields) => {
  let finalPath = path;
  fields.filter((field) => field.pathParam).forEach((field) => {
    finalPath = finalPath.replace(`{${field.key}}`, encodeURIComponent(values[field.key] || ""));
  });
  return finalPath;
};

const buildQuery = (values, fields) => {
  const query = {};
  fields.filter((field) => field.query).forEach((field) => {
    query[field.key] = values[field.key];
  });
  return query;
};

const buildBody = (values, fields) => {
  const body = {};
  fields.filter((field) => !field.pathParam && !field.query).forEach((field) => {
    const raw = values[field.key];
    if (raw === undefined || String(raw).trim() === "") return;
    if (field.transform === "erpItems") {
      const items = String(raw)
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [sku, quantity, expiryDate] = line.split(",").map((part) => part.trim());
          return { sku, quantity: Number(quantity || 0), expiryDate };
        });
      body.items = items;
      body.inventorySkus = items;
      return;
    }
    if (field.key === "hasDrugLicense") {
      body[field.key] = String(raw).toLowerCase() === "true";
      return;
    }
    body[field.key] = field.numeric ? Number(raw) : raw;
  });
  return body;
};

const missingRequired = (values, fields) => fields.filter((field) => field.pathParam && !String(values[field.key] || "").trim());

const findArrays = (data) => {
  if (!data || typeof data !== "object") return [];
  const arrays = [];
  Object.entries(data).forEach(([key, value]) => {
    if (Array.isArray(value)) arrays.push({ key, items: value });
    if (value && typeof value === "object" && !Array.isArray(value)) {
      Object.entries(value).forEach(([childKey, childValue]) => {
        if (Array.isArray(childValue)) arrays.push({ key: childKey, items: childValue });
      });
    }
  });
  return arrays.filter((entry) => entry.items.length > 0);
};

const itemTitle = (item) =>
  item.title || item.shopName || item.name || item.targetListing?.title || item.user?.shopName || item.seller?.shopName || item.type || item.status || "StockGo record";

const itemSubtitle = (item) => {
  const parts = [
    item.category,
    item.city,
    item.area,
    item.phone,
    item.email,
    item.status,
    item.requestedCartons ? `${item.requestedCartons} cartons` : "",
    item.availableCartons ? `${item.availableCartons} cartons available` : "",
    item.amount ? money(item.amount) : "",
    item.askingClearancePrice ? money(item.askingClearancePrice) : "",
    item.offeredCashAmount ? money(item.offeredCashAmount) : "",
    item.createdAt ? String(item.createdAt).slice(0, 10) : "",
  ].filter(Boolean);
  return parts.join(" • ") || "Details backend se load ho gayi hain.";
};

const metricEntries = (data) => {
  if (!data || typeof data !== "object") return [];
  const source = data.mobileBootstrap?.shopProfile || data.adminOverview || data.investorAuditReport?.unitEconomicsAndRevenue || data.creditScoreReport || data;
  return Object.entries(source)
    .filter(([, value]) => ["string", "number", "boolean"].includes(typeof value))
    .slice(0, 6)
    .map(([key, value]) => ({ key, value: typeof value === "number" && /PKR|Balance|Revenue|GMV|Price|Amount/i.test(key) ? money(value) : String(value) }));
};

export default function FeatureScreen({ route }) {
  const feature = getFeature(route.params?.featureId);
  const [values, setValues] = useState(() => (feature ? initialValues(feature) : {}));
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [recording, setRecording] = useState(null);
  const [voiceUri, setVoiceUri] = useState("");

  const fields = useMemo(() => (feature ? allFields(feature) : []), [feature]);
  const arrays = useMemo(() => findArrays(result), [result]);
  const metrics = useMemo(() => metricEntries(result), [result]);

  const load = useCallback(async () => {
    if (!feature?.load) return;
    const loadFields = feature.load.fields || [];
    if (missingRequired(values, loadFields).length > 0) return;
    setError("");
    setLoading(true);
    try {
      const data = await callFeature({
        method: feature.load.method,
        path: buildPath(feature.load.path, values, loadFields),
        query: buildQuery(values, loadFields),
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [feature, values]);

  useEffect(() => {
    if (!feature?.load) return;
    const loadFields = feature.load.fields || [];
    if (loadFields.some((f) => f.pathParam)) return;
    load();
    // Only auto-load once when opening a feature screen; user taps Load/Submit after typing filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feature?.id]);

  if (!feature) {
    return (
      <Screen>
        <EmptyState title="Feature nahi mila" message="Work Areas se dobara feature choose karein." />
      </Screen>
    );
  }

  const submit = async () => {
    if (!feature.action) return load();
    const actionFields = feature.action.fields || [];
    const missing = missingRequired(values, actionFields);
    if (missing.length > 0) {
      setError(`Yeh fields zaroori hain: ${missing.map((field) => field.label).join(", ")}`);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await callFeature({
        method: feature.action.method,
        path: buildPath(feature.action.path, values, actionFields),
        body: buildBody(values, actionFields),
      });
      setResult(data);
      Alert.alert("StockGo", data.message || "Kaam ho gaya hai.");
      if (feature.load) load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const setValue = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));

  const startVoice = async () => {
    setError("");
    const permission = await Audio.requestPermissionsAsync();
    if (!permission.granted) {
      setError("Microphone permission nahi mili. Phone settings se StockGo ko microphone access dein.");
      return;
    }
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
    const nextRecording = new Audio.Recording();
    await nextRecording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
    await nextRecording.startAsync();
    setRecording(nextRecording);
    setVoiceUri("");
  };

  const stopVoice = async () => {
    if (!recording) return;
    await recording.stopAndUnloadAsync();
    setVoiceUri(recording.getURI() || "");
    setRecording(null);
  };

  const sendVoice = async () => {
    const proposalId = String(values.proposalId || "").trim();
    if (!proposalId || !voiceUri) {
      setError("Voice note ke liye Proposal ID aur recording dono chahiye.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await api.sendChatVoiceNote(proposalId, voiceUri);
      setResult(data);
      Alert.alert("StockGo", data.message || "Voice note bheja gaya.");
      setVoiceUri("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <Title subtitle={feature.subtitle}>{feature.title}</Title>
        <Card>
          <View style={styles.chipRow}>
            <Chip>{feature.group}</Chip>
            <Chip tone="amber">{feature.load ? "Live data" : "Action"}</Chip>
          </View>
          {fields.map((field) => (
            <Field
              key={field.key}
              label={field.label}
              value={values[field.key] || ""}
              onChangeText={setValue(field.key)}
              placeholder={field.placeholder}
              keyboardType={field.keyboardType}
              autoCapitalize={field.autoCapitalize || "sentences"}
              multiline={field.multiline}
              style={field.multiline ? styles.multiline : undefined}
            />
          ))}
          {feature.load ? <Button title="Data load karein" variant="secondary" onPress={load} loading={loading} /> : null}
          {feature.action ? <Button title={feature.action.button || "Submit karein"} onPress={submit} loading={loading} /> : null}
          {feature.id === "safe-chat" ? (
            <View style={styles.voiceBox}>
              <Text style={styles.voiceTitle}>Voice note</Text>
              <Button title={recording ? "Recording stop karein" : "Voice record karein"} variant="secondary" onPress={recording ? stopVoice : startVoice} />
              {voiceUri ? <Button title="Voice note bhejein" onPress={sendVoice} loading={loading} /> : null}
            </View>
          ) : null}
          <ErrorText message={error} />
          {result?.message ? <Text style={styles.success}>{result.message}</Text> : null}
        </Card>

        {metrics.length > 0 ? (
          <View style={styles.metrics}>
            {metrics.map((metric) => (
              <StatCard key={metric.key} label={metric.key} value={metric.value} />
            ))}
          </View>
        ) : null}

        {arrays.length === 0 && !loading ? (
          <EmptyState title="Abhi data nahi dikha" message="Data load karein ya action submit karein. Backend se result aane par yahan cards dikhenge." />
        ) : null}

        {arrays.map((entry) => (
          <View key={entry.key} style={styles.arrayBlock}>
            <Text style={styles.arrayTitle}>{entry.key} ({entry.items.length})</Text>
            <FlatList contentContainerStyle={layout.content}
              data={entry.items}
              keyExtractor={(item, index) => String(item._id || item.id || index)}
              renderItem={({ item }) => (
                <Card>
                  <Text style={styles.itemTitle}>{itemTitle(item)}</Text>
                  <Text style={styles.itemSubtitle}>{itemSubtitle(item)}</Text>
                  {item._id ? <Text style={styles.idText}>ID: {item._id}</Text> : null}
                </Card>
              )}
              scrollEnabled={false}
            />
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
  chipRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginBottom: 12 },
  multiline: { minHeight: 96, textAlignVertical: "top", paddingTop: 12 },
  success: { color: colors.emerald, fontSize: 13, fontWeight: "800", marginTop: 10, lineHeight: 18 },
  voiceBox: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  voiceTitle: { color: colors.ink, fontSize: 15, fontWeight: "900", marginBottom: 8 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 },
  arrayBlock: { marginTop: 8 },
  arrayTitle: { color: colors.ink, fontSize: 16, fontWeight: "900", marginBottom: 8, textTransform: "capitalize" },
  itemTitle: { color: colors.ink, fontSize: 15, fontWeight: "900" },
  itemSubtitle: { color: colors.muted, fontSize: 12, marginTop: 5, lineHeight: 17 },
  idText: { color: colors.muted, fontSize: 11, marginTop: 6 },
});
