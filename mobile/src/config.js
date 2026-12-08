import Constants from "expo-constants";
import { Platform } from "react-native";

const extraApiUrl = Constants.expoConfig?.extra?.apiUrl || "";
const envApiUrl = process.env.EXPO_PUBLIC_API_URL || "";

export const API_BASE =
  envApiUrl ||
  extraApiUrl ||
  (Platform.OS === "android" ? "http://10.0.2.2:5000" : "http://localhost:5000");
