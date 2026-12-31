import { Stack, router, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useFonts } from "expo-font";
import {
  Fustat_300Light,
  Fustat_400Regular,
  Fustat_500Medium,
  Fustat_600SemiBold,
  Fustat_700Bold,
  Fustat_800ExtraBold,
} from "@expo-google-fonts/fustat";
import { FredokaOne_400Regular } from "@expo-google-fonts/fredoka-one";
import { ActivityIndicator, Alert, Pressable, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Text from "@/components/Text";
import { ThemeProvider, useTheme } from "../context/ThemeContext";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { MessProvider, useMess } from "../context/MessContext";
import "./global.css";

void SplashScreen.preventAutoHideAsync();

function AuthRedirector() {
  const { session, isLoading } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading) return;

    const isLoginRoute = pathname === "/" || pathname === "/signup";
    const isPublicRoute =
      isLoginRoute ||
      pathname === "/forgot-password" ||
      pathname === "/verify-reset-code";
    if (!session && !isPublicRoute) {
      router.replace("/");
    } else if (session && isLoginRoute) {
      router.replace("/tabs/Home");
    }
  }, [isLoading, pathname, session]);

  return null;
}

function MessStatus() {
  const { session, signOut } = useAuth();
  const { mess, isLoading, error, refresh } = useMess();

  if (!session || mess || (!isLoading && !error)) return null;

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (cause) {
      Alert.alert(
        "Sign out failed",
        cause instanceof Error ? cause.message : "Please try again.",
      );
    }
  };

  return (
    <View className="absolute inset-0 z-50 items-center justify-center bg-base px-8">
      {isLoading ? (
        <>
          <ActivityIndicator />
          <Text className="mt-4 text-center text-100">Connecting to your mess…</Text>
        </>
      ) : (
        <>
          <Text className="text-center text-xl font-semibold text-100">
            Your mess data is unavailable
          </Text>
          <Text className="mt-3 text-center text-200">{error}</Text>
          <Pressable
            className="mt-6 rounded-xl bg-black px-8 py-4"
            onPress={() => void refresh()}
          >
            <Text className="font-semibold text-inverted">Retry</Text>
          </Pressable>
          <Pressable className="mt-4 px-8 py-3" onPress={() => void handleSignOut()}>
            <Text className="text-100">Sign out and sign in again</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function AppStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fustat_300Light,
    Fustat_400Regular,
    Fustat_500Medium,
    Fustat_600SemiBold,
    Fustat_700Bold,
    Fustat_800ExtraBold,
    FredokaOne_400Regular,
  });

  useEffect(() => {
    if (!fontsLoaded && !fontError) return;

    if (fontError) {
      console.error("Failed to load application fonts:", fontError);
    }

    void SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <MessProvider>
            <AppStatusBar />
            <AuthRedirector />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="signup" />
              <Stack.Screen name="forgot-password" />
              <Stack.Screen name="verify-reset-code" />
              <Stack.Screen name="reset-password" />
              <Stack.Screen name="tabs" />
              <Stack.Screen name="meal-record" />
            </Stack>
            <MessStatus />
          </MessProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}