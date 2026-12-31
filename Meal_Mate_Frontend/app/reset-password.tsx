import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Text from "@/components/Text";
import GridBackground from "@/components/GridBackground";
import { Ionicon, MaterialCommunityIcon } from "@/components/Icons";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";

const Requirement = ({ checked, label }: { checked: boolean; label: string }) => (
  <View className="mt-2 flex-row items-center">
    {checked ? (
      <View className="h-5 w-5 items-center justify-center rounded-full bg-[#111827]">
        <Ionicon name="checkmark" size={13} className="text-white" />
      </View>
    ) : (
      <View className="h-5 w-5 items-center justify-center rounded-full border border-300">
        <Ionicon name="checkmark" size={13} className="text-300" />
      </View>
    )}
    <Text className="ml-2 text-sm text-300">{label}</Text>
  </View>
);

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { theme } = useTheme();
  const { resetPassword, signOut } = useAuth();

  const hasLength = password.length >= 8;
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const hasNumber = /\d/.test(password);

  const handleComplete = async () => {
    if (!password || !confirmPassword) {
      Alert.alert("Required", "Enter and confirm your new password.");
      return;
    }
    if (!hasLength || !hasSymbol || !hasNumber) {
      Alert.alert("Strong password required", "Use 8 characters, one symbol, and one number.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords do not match", "Confirm your password and try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      await resetPassword(password);
      await signOut();
      router.replace("/");
    } catch (error) {
      Alert.alert(
        "Could not reset password",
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
          <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            <View className="flex-row items-center px-5 py-4">
              <Pressable
                className="h-10 w-10 items-center justify-center"
                onPress={() => router.back()}
              >
                <Ionicon name="chevron-back" size={26} className="text-100" />
              </Pressable>
            </View>

            <View className="mt-14 px-8">
              <Text className="text-center text-[32px] font-bold text-100">
                Reset Password
              </Text>
              <Text className="mt-3 text-center text-[16px] leading-6 text-300">
                Create a new strong password
              </Text>

              <View className="mt-10">
                <Text className="mb-2 text-base font-semibold text-200">
                  New Password
                </Text>
                <View className="flex-row items-center rounded-xl border border-200-input bg-100 px-4">
                  <MaterialCommunityIcon
                    name="lock-outline"
                    size={20}
                    className="text-300"
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="********"
                    secureTextEntry={!showPassword}
                    autoComplete="new-password"
                    className="flex-1 px-3 py-4 text-300 placeholder:text-300"
                    editable={!isSubmitting}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((value) => !value)}>
                    <Ionicon
                      name={showPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      className="text-300"
                    />
                  </TouchableOpacity>
                </View>

                <View className="mt-3 rounded-xl border border-300-tiny px-4 py-3">
                  <Requirement checked={hasLength} label="At least 8 characters" />
                  <Requirement checked={hasSymbol} label="At least 1 symbol" />
                  <Requirement checked={hasNumber} label="At least 1 number" />
                </View>

                <Text className="mb-2 mt-6 text-base font-semibold text-200">
                  Confirm Password
                </Text>
                <View className="flex-row items-center rounded-xl border border-200-input bg-100 px-4">
                  <MaterialCommunityIcon
                    name="lock-outline"
                    size={20}
                    className="text-300"
                  />
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="********"
                    secureTextEntry={!showConfirmPassword}
                    autoComplete="new-password"
                    className="flex-1 px-3 py-4 text-300 placeholder:text-300"
                    editable={!isSubmitting}
                  />
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword((value) => !value)}
                  >
                    <Ionicon
                      name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                      size={20}
                      className="text-300"
                    />
                  </TouchableOpacity>
                </View>

                <Pressable
                  className="mt-8 rounded-[10px] bg-black px-4 py-4"
                  onPress={handleComplete}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-center text-lg font-bold text-inverted">
                      Complete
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
