import React from "react";
import { StyleSheet, Text } from "react-native";
import { Button, Card, Screen, Title } from "../components";
import { useLanguage } from "../LanguageContext";
import { colors } from "../theme";

export default function LanguageScreen() {
  const { language, setLanguage } = useLanguage();
  return (
    <Screen>
      <Title subtitle="App ki main language choose karein.">Urdu / English</Title>
      <Card>
        <Text style={styles.text}>Current language: {language === "ur" ? "Roman Urdu" : "English"}</Text>
        <Button title="English" variant={language === "en" ? "primary" : "secondary"} onPress={() => setLanguage("en")} />
        <Button title="Roman Urdu" variant={language === "ur" ? "primary" : "secondary"} onPress={() => setLanguage("ur")} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.muted, fontSize: 13, marginBottom: 12 },
});
