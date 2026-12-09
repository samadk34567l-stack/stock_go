import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/AuthContext";
import { LanguageProvider, useLanguage } from "./src/LanguageContext";
import { LoginScreen, SignupScreen } from "./src/screens/AuthScreens";
import HomeScreen from "./src/screens/HomeScreen";
import MarketplaceScreen from "./src/screens/MarketplaceScreen";
import LotDetailScreen from "./src/screens/LotDetailScreen";
import PostLotScreen from "./src/screens/PostLotScreen";
import DealsScreen from "./src/screens/DealsScreen";
import WalletScreen from "./src/screens/WalletScreen";
import AccountScreen from "./src/screens/AccountScreen";
import AdminScreen from "./src/screens/AdminScreen";
import WorkAreasScreen from "./src/screens/WorkAreasScreen";
import FeatureScreen from "./src/screens/FeatureScreen";
import LanguageScreen from "./src/screens/LanguageScreen";
import { AdminInvestorScreen, AiDealAgentScreen, EnterpriseSaasScreen, KarachiSpecialsScreen, PakistanLocalMandiScreen, ProFeaturesScreen, GapToolsScreen, AiVipFactoryScreen, BigFeaturesScreen, EngagementHubScreen, LiveAuctionsScreen, MandiHubScreen, MyGodamScreen, PortExportBadgesScreen, TraderDashboardScreen, WantedStockScreen } from "./src/screens/WebCopyScreens";
import { colors } from "./src/theme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MarketStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MarketplaceHome" component={MarketplaceScreen} />
      <Stack.Screen name="LotDetail" component={LotDetailScreen} />
    </Stack.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WorkAreas" component={WorkAreasScreen} />
      <Stack.Screen name="FeatureDetail" component={FeatureScreen} />
      <Stack.Screen name="PostLot" component={PostLotScreen} />
      <Stack.Screen name="AccountHome" component={AccountScreen} />
      <Stack.Screen name="AdminHome" component={AdminScreen} />
      <Stack.Screen name="Language" component={LanguageScreen} />
      <Stack.Screen name="TraderDashboard" component={TraderDashboardScreen} />
      <Stack.Screen name="MandiHub" component={MandiHubScreen} />
      <Stack.Screen name="PortExportBadges" component={PortExportBadgesScreen} />
      <Stack.Screen name="AiVipFactory" component={AiVipFactoryScreen} />
      <Stack.Screen name="LiveAuctions" component={LiveAuctionsScreen} />
      <Stack.Screen name="WantedStock" component={WantedStockScreen} />
      <Stack.Screen name="MyGodam" component={MyGodamScreen} />
      <Stack.Screen name="EngagementHub" component={EngagementHubScreen} />
      <Stack.Screen name="AdminInvestor" component={AdminInvestorScreen} />
      <Stack.Screen name="BigFeatures" component={BigFeaturesScreen} />
      <Stack.Screen name="AiDealAgent" component={AiDealAgentScreen} />
      <Stack.Screen name="ProFeatures" component={ProFeaturesScreen} />
      <Stack.Screen name="KarachiSpecials" component={KarachiSpecialsScreen} />
      <Stack.Screen name="PakistanLocalMandi" component={PakistanLocalMandiScreen} />
      <Stack.Screen name="EnterpriseSaas" component={EnterpriseSaasScreen} />
      <Stack.Screen name="GapTools" component={GapToolsScreen} />
    </Stack.Navigator>
  );
}



function MainTabs() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const isAdmin = user?.role === "admin";
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.emerald,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "800" },
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: t("home") }} />
      <Tab.Screen name="Market" component={MarketStack} options={{ tabBarLabel: t("market") }} />
      {!isAdmin ? <Tab.Screen name="Deals" component={DealsScreen} options={{ tabBarLabel: t("deals") }} /> : null}
      {!isAdmin ? <Tab.Screen name="Wallet" component={WalletScreen} options={{ tabBarLabel: t("wallet") }} /> : null}
      {isAdmin ? <Tab.Screen name="Admin" component={AdminScreen} options={{ tabBarLabel: "Admin" }} /> : null}
      <Tab.Screen name="More" component={MoreStack} options={{ tabBarLabel: t("more") }} />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.emerald} size="large" />
        <Text style={{ color: colors.muted, marginTop: 12, fontWeight: "700" }}>StockGo load ho raha hai...</Text>
      </View>
    );
  }
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Signup" component={SignupScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LanguageProvider>
          <NavigationContainer>
            <StatusBar style="dark" />
            <RootNavigator />
          </NavigationContainer>
        </LanguageProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
