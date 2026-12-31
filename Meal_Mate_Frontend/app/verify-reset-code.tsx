import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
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
import { Ionicon } from "@/components/Icons";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

export default function VerifyResetCode() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = typeof params.email === "string" ? params.email : "";
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(59);
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  const { theme } = useTheme();
  const { verifyPasswordResetCode, requestPasswordReset } = useAuth();

  useEffect(() => {
    if (secondsRemaining <= 0) return;
    const timer = setTimeout(() => setSecondsRemaining((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsRemaining]);

  const updateDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });
    if (digit && index < digits.length - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = digits.join("");
    if (!email) {
      Alert.alert("Missing email", "Go back and enter your email again.");
      return;
    }
    if (code.length !== 6) {
      Alert.alert("Required", "Enter the 6-digit code.");
      return;
    }

    setIsSubmitting(true);
    try {
      await verifyPasswordResetCode(email, code);
      router.replace("/reset-password");
    } catch (error) {
      Alert.alert(
        "Verification failed",
        error instanceof Error ? error.message : "Please check the code and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email || secondsRemaining > 0) return;
    try {
      await requestPasswordReset(email);
      setSecondsRemaining(59);
      Alert.alert("Code sent", "A new verification code was sent to your email.");
    } catch (error) {
      Alert.alert(
        "Could not resend code",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  const maskedEmail = email.includes("@")
    ? `${email.slice(0, 1)}${"*".repeat(Math.max(3, email.indexOf("@") - 1))}${email.slice(email.indexOf("@"))}`
    : "your email";

  return (
    <View className="flex-1 bg-100">
      <GridBackground
        size={50}
        opacity={0.3}
        color={theme === "dark" ? "#3F3F46" : "#D4D4D8"}
      />
      <SafeAreaView className="z-10 flex-1 bg-transparent">
        <KeyboardAvoidingView className="flex-1">
          <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <View className="flex-row items-center px-5 py-4">
              <Pressable
                className="h-10 w-10 items-center justify-center"
                onPress={() => router.back()}
              >
                <Ionicon name="chevron-back" size={26} className="text-100" />
              </Pressable>
            </View>

            <View className="mt-16 px-8">
              <Text className="text-center text-[32px] font-bold text-100">
                Enter OTP
              </Text>
              <Text className="mt-3 text-center text-[16px] leading-6 text-300">
                Code sent to {maskedEmail}
              </Text>

              <View className="mt-12 flex-row justify-between">
                {digits.map((digit, index) => (
                  <TextInput
                    key={index}
                    ref={(input) => {
                      inputs.current[index] = input;
                    }}
                    value={digit}
                    onChangeText={(value) => updateDigit(index, value)}
                    keyboardType="number-pad"
                    maxLength={1}
                    autoFocus={index === 0}
                    onKeyPress={({ nativeEvent }) => {
                      if (nativeEvent.key === "Backspace" && !digits[index] && index > 0) {
                        inputs.current[index - 1]?.focus();
                      }
                    }}
                    className="h-[72px] w-[14%] rounded-xl border border-200-input bg-100 text-center text-2xl font-semibold text-100"
                    editable={!isSubmitting}
                  />
                ))}
              </View>

              <View className="mt-8 flex-row items-center justify-center">
                <Ionicon name="time-outline" size={22} className="text-300" />
                <Text className="ml-2 text-base text-300">
                  Resend code in
                </Text>
                <Text className="ml-2 text-base font-semibold text-100">
                  {secondsRemaining > 0
                    ? `0:${String(secondsRemaining).padStart(2, "0")}`
                    : ""}
                </Text>
              </View>

              <Pressable
                className="mt-5 items-center rounded-xl px-4 py-3"
                onPress={handleResend}
                disabled={secondsRemaining > 0}
              >
                <Text
                  className={`text-lg font-semibold ${
                    secondsRemaining > 0 ? "text-300" : "text-100"
                  }`}
                >
                  Resend code
                </Text>
              </Pressable>

              <Pressable
                className="mt-5 rounded-[10px] bg-black px-4 py-4"
                onPress={handleVerify}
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
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
