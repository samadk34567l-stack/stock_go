import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, getResponsiveLayout, layout } from "./theme";

export function Screen({ children, style }) {
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);
  return <SafeAreaView edges={["top"]} style={[styles.screen, { padding: responsive.screenPadding }, style]}><View style={[styles.screenInner, responsive.contentMaxWidth ? { maxWidth: responsive.contentMaxWidth, alignSelf: "center", width: "100%" } : null]}>{children}</View></SafeAreaView>;
}

export function Title({ children, subtitle }) {
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);
  return (
    <View style={[styles.titleWrap, { padding: responsive.heroPadding }]}>
      <Text style={styles.titleKicker}>StockGo</Text>
      <Text style={[styles.title, { fontSize: responsive.heroTitleSize }]}>{children}</Text>
      {subtitle ? <Text style={[styles.subtitle, { fontSize: responsive.heroTextSize }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function PageHeader(props) { return <Title {...props} />; }

export function Field({ label, style, ...props }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor="#94a3b8" style={[styles.input, style]} {...props} />
    </View>
  );
}

export function Button({ title, onPress, loading, variant = "primary", disabled }) {
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { minHeight: responsive.buttonHeight },
        variant === "secondary" && styles.buttonSecondary,
        variant === "danger" && styles.buttonDanger,
        pressed && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
      ]}
    >
      {loading ? <ActivityIndicator color={variant === "secondary" ? colors.emerald : "#fff"} /> : null}
      <Text style={[styles.buttonText, variant === "secondary" && styles.buttonTextSecondary]}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style }) {
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);
  return <View style={[styles.card, { padding: responsive.cardPadding }, style]}>{children}</View>;
}

export function Chip({ children, tone = "green" }) {
  return (
    <View style={[styles.chip, tone === "amber" && styles.chipAmber, tone === "red" && styles.chipRed]}>
      <Text style={[styles.chipText, tone === "amber" && styles.chipTextAmber, tone === "red" && styles.chipTextRed]}>{children}</Text>
    </View>
  );
}

export function EmptyState({ title, message }) {
  return (
    <Card style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{message}</Text>
    </Card>
  );
}

export function StatCard({ label, value, hint }) {
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);
  return (
    <View style={[styles.statCard, { flexBasis: responsive.statBasis, minWidth: responsive.statMinWidth, padding: responsive.cardPadding }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
    </View>
  );
}

export function FeatureRow({ icon, title, subtitle, onPress, badge }) {
  const { width } = useWindowDimensions();
  const responsive = getResponsiveLayout(width);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.featureRow, { padding: responsive.rowPadding }, pressed && styles.featureRowPressed]}>
      <View style={[styles.featureIcon, { width: responsive.iconSize, height: responsive.iconSize }]}><Text style={styles.featureIconText}>{icon}</Text></View>
      <View style={styles.featureTextWrap}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureSubtitle}>{subtitle}</Text>
      </View>
      {badge ? <Chip tone="amber">{badge}</Chip> : <Text style={styles.chevron}>›</Text>}
    </Pressable>
  );
}

export function SectionHeader({ title, subtitle }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function ErrorText({ message, children }) {
  const text = message || children;
  if (!text) return null;
  return <Text style={styles.error}>{text}</Text>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: layout.screenPadding },
  screenInner: { flex: 1 },
  titleWrap: { backgroundColor: colors.navy, borderWidth: 1, borderColor: "#a7f3d0", borderRadius: layout.heroRadius, padding: 18, marginBottom: 14 },
  titleKicker: { color: "#a7f3d0", fontSize: 11, fontWeight: "900", textTransform: "uppercase", marginBottom: 6 },
  title: { color: "#ffffff", fontSize: 28, fontWeight: "900", letterSpacing: -0.5 },
  subtitle: { color: "#dbeafe", fontSize: 13, marginTop: 6, lineHeight: 18 },
  fieldWrap: { marginBottom: 12 },
  label: { color: colors.ink, fontSize: 12, fontWeight: "800", marginBottom: 6 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 18,
    backgroundColor: "#fff",
    color: colors.ink,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  button: {
    minHeight: 50,
    borderRadius: 999,
    backgroundColor: colors.emerald,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 8,
  },
  buttonSecondary: { backgroundColor: colors.emeraldLight, borderWidth: 1, borderColor: "#a7f3d0" },
  buttonDanger: { backgroundColor: colors.red },
  buttonPressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: "#fff", fontSize: 15, fontWeight: "900" },
  buttonTextSecondary: { color: colors.emerald },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: layout.cardRadius,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  chip: { alignSelf: "flex-start", backgroundColor: colors.emeraldLight, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  chipAmber: { backgroundColor: colors.amberLight },
  chipRed: { backgroundColor: colors.redLight },
  chipText: { color: colors.emerald, fontSize: 11, fontWeight: "900" },
  chipTextAmber: { color: colors.amber },
  chipTextRed: { color: colors.red },
  empty: { alignItems: "center", paddingVertical: 28 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: "900", textAlign: "center" },
  emptyText: { color: colors.muted, fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 18 },
  error: { color: colors.red, fontSize: 13, fontWeight: "700", marginVertical: 8, lineHeight: 18 },
  statCard: { flex: 1, minWidth: 140, backgroundColor: "#fff", borderWidth: 1, borderColor: "#bbf7d0", borderRadius: 18, padding: 14 },
  statLabel: { color: colors.muted, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  statValue: { color: colors.ink, fontSize: 20, fontWeight: "900", marginTop: 4 },
  statHint: { color: colors.muted, fontSize: 11, marginTop: 3 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border, borderRadius: layout.rowRadius, padding: 14, marginBottom: 10 },
  featureRowPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  featureIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.emeraldLight, alignItems: "center", justifyContent: "center" },
  featureIconText: { color: colors.emerald, fontSize: 13, fontWeight: "900" },
  featureTextWrap: { flex: 1, minWidth: 0 },
  featureTitle: { color: colors.ink, fontSize: 15, fontWeight: "900" },
  featureSubtitle: { color: colors.muted, fontSize: 12, marginTop: 3, lineHeight: 16 },
  chevron: { color: colors.muted, fontSize: 24, fontWeight: "700" },
  sectionHeader: { marginTop: 18, marginBottom: 10 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: "900" },
  sectionSubtitle: { color: colors.muted, fontSize: 12, marginTop: 3 },
});
