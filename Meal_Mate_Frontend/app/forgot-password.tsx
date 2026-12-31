import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Text from "@/components/Text";
import GridBackground from "@/components/GridBackground";
import { MaterialCommunityIcon, Ionicon } from "@/components/Icons";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { theme } = useTheme();
  const { requestPasswordReset } = useAuth();

  const handleSendCode = async () => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      Alert.alert("Required", "Enter your email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      await requestPasswordReset(normalizedEmail);
      router.push({
        pathname: "/verify-reset-code",
        params: { email: normalizedEmail },
      });
    } catch (error) {
      Alert.alert(
        "Could not send code",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-100">
      <GridBackground
        size={50}
        opacity={0.3}
        color={theme === "dark" ? "#3F3F46" : "#D4D4D8"}
      />
      <SafeAreaView className="z-10 flex-1 bg-transparent">
        <KeyboardAvoidingView className="flex-1">
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="flex-row items-center px-5 py-4">
              <Pressable
                className="h-10 w-10 items-center justify-center"
                onPress={() => router.back()}
              >
                <Ionicon name="chevron-back" size={26} className="text-100" />
              </Pressable>
            </View>

            <View className="mt-20 px-8">
              <Text className="text-center text-[32px] font-bold text-100">
                Forgot Password?
              </Text>
              <Text className="mt-3 text-center text-[16px] leading-6 text-300">
                Enter your email and we&apos;ll send you a recovery code.
              </Text>

              <View className="mt-10">
                <Text className="mb-2 text-base font-semibold text-200">Email</Text>
                <View className="flex-row items-center rounded-xl border border-200-input bg-100 px-4">
                  <MaterialCommunityIcon
                    name="email-outline"
                    size={20}
                    className="text-300"
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="example@gmail.com"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    className="flex-1 px-3 py-4 text-300 placeholder:text-300"
                    editable={!isSubmitting}
                  />
                </View>

                <View className="mt-5 flex-row items-start rounded-xl border border-300-tiny px-4 py-4">
                  <Ionicon name="information-circle-outline" size={20} className="mt-0.5 text-300" />
                  <Text className="ml-3 flex-1 text-sm leading-5 text-300">
                    A 6-digit verification code will be sent to your associated email.
                  </Text>
                </View>

                <Pressable
                  className="mt-8 rounded-[10px] bg-black px-4 py-4"
                  onPress={handleSendCode}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-center text-lg font-bold text-inverted">
                      Send code
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
