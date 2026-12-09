import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useAuth } from "../AuthContext";
import { FeatureRow, Field, Screen, SectionHeader, Title } from "../components";
import { WORK_AREA_GROUPS, visibleFeatures } from "../features";
import { layout } from "../theme";

export default function WorkAreasScreen({ navigation, route }) {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const selectedGroup = route.params?.groupId;
  const features = visibleFeatures(user);

  const groups = useMemo(() => {
    const term = search.trim().toLowerCase();
    return WORK_AREA_GROUPS
      .filter((group) => !group.adminOnly || user?.role === "admin")
      .filter((group) => !selectedGroup || group.id === selectedGroup)
      .map((group) => ({
        ...group,
        features: features.filter((feature) => feature.group === group.id && (!term || `${feature.title} ${feature.subtitle}`.toLowerCase().includes(term))),
      }))
      .filter((group) => group.features.length > 0);
  }, [features, search, selectedGroup, user]);

  const openFeature = (feature) => {
    if (feature.screen === "Language") {
      navigation.navigate("Language");
      return;
    }
    if (feature.screen) {
      navigation.navigate(feature.screen);
      return;
    }
    navigation.navigate("FeatureDetail", { featureId: feature.id });
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Title subtitle="Web ki tarah har feature apne work area mein.">Work Areas</Title>
        <Field label="Feature search" value={search} onChangeText={setSearch} placeholder="Auction, wallet, gate-pass..." />
        {groups.map((group) => (
          <View key={group.id}>
            <SectionHeader title={group.title} subtitle={group.subtitle} />
            {group.features.map((feature) => (
              <FeatureRow key={feature.id} icon={feature.icon} title={feature.title} subtitle={feature.subtitle} onPress={() => openFeature(feature)} />
            ))}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: layout.content,
});
