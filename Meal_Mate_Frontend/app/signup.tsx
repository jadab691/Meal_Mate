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
import Text from "@/components/Text";

import { MaterialCommunityIcon, Ionicon, Octicon } from "@/components/Icons";
import GridBackground from "@/components/GridBackground";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const Signup = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signUp } = useAuth();
  const { theme } = useTheme();

  const handleSignUp = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      Alert.alert("Required", "Enter your name, email, and password.");
      return;
    }
    if (password.length < 10) {
      Alert.alert("Password too short", "Use at least 10 characters.");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Passwords do not match", "Confirm your password and try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const hasSession = await signUp({
        email: email.trim().toLowerCase(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (!hasSession) {
        Alert.alert(
          "Confirm your email",
          "Check your inbox to confirm your account, then sign in.",
        );
        router.replace("/");
      }
    } catch (error) {
      Alert.alert(
        "Sign up failed",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-base">
      <GridBackground
        size={50}
        opacity={0.3}
        color={theme === "dark" ? "#3F3F46" : "#D4D4D8"}
      />
      <SafeAreaView className="z-10 flex-1 bg-transparent">
        <KeyboardAvoidingView className="flex-1">
        <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1 }}>
          <View className="flex-row items-center justify-center py-10">
            <Text className="text-4xl font-semibold text-100">Sign Up</Text>
          </View>

          {/* Sign Up Section and logo */}
          <View className="items-center justify-center py-5">
            <View className="items-center justify-center">
              <View className="h-20 w-20  border rounded-2xl bg-black" />
              <View className="items-center justify-center py-3">
                <Text className="text-3xl mt-2 font-bold text-100-light">
                  Create Account
                </Text>
                <Text className="text-base text-300">
                  Sign up to get started with your mess management
                </Text>
              </View>
            </View>
          </View>

          {/* Email & password section */}
          <View className="mx-8  py-2">
            <View className=" py-3">
              <Text className="text-lg font-bold text-200">Name</Text>
              <View className="flex-row items-center border border-200-input rounded-md">
                <Octicon
                  className="pl-3 text-300"
                  name="person"
                  size={14}
                />
                <TextInput
                  placeholder="e.g. Mahbubur Rahman Rahi"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  className="py-3 px-1 text-100 placeholder:text-300"
                />
              </View>
            </View>

            <View className=" py-3">
              <Text className="text-lg font-bold text-200">Email</Text>
              <View className="flex-row items-center border border-200-input rounded-md">
                <MaterialCommunityIcon
                  className="pl-3 text-300"
                  name="email-outline"
                  size={14}
                />
                <TextInput
                  placeholder="example@gmail.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  className="flex-1 py-3 text-100 placeholder:text-300"
                />
              </View>
            </View>

            <View className="py-2">
              <Text className="text-lg font-bold text-200">Password</Text>

              {/* Input + Eye-Icon*/}
              <View className="flex-row items-center border border-200-input rounded-md">
                <MaterialCommunityIcon
                  className="pl-3 text-300"
                  name="lock-outline"
                  size={14}
                />
                <TextInput
                  placeholder="************"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  autoComplete="new-password"
                  className="flex-1 py-3 text-100 placeholder:text-300"
                />

                <TouchableOpacity
                  className="px-4 py-3 text-300"
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicon
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    className="text-300"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View className=" py-2">
              <Text className="text-lg font-bold text-200">
                Confirm Password
              </Text>

              <View className="flex-row items-center border border-200-input rounded-md">
                <MaterialCommunityIcon
                  className="pl-3 text-300"
                  name="lock-outline"
                  size={14}
                />
                <TextInput
                  placeholder="************"
                  secureTextEntry={!showConfirmPassword}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  autoComplete="new-password"
                  className="flex-1 py-3 text-100 placeholder:text-300"
                />

                <TouchableOpacity
                  className="px-4 py-3 text-300"
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Ionicon
                    name={
                      showConfirmPassword ? "eye-outline" : "eye-off-outline"
                    }
                    size={20}
                    className="text-300"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Button section */}
            <View className=" py-5">
              <Pressable
                className="bg-black rounded-xl py-4 px-4 mt-5"
                onPress={handleSignUp}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="text-center text-lg font-bold text-inverted">
                    Sign Up
                  </Text>
                )}
              </Pressable>
            </View>
            <View className="flex-row justify-center items-center">
              <Text className="text-base font-normal text-300">
                Already have an account?
              </Text>

              <Pressable onPress={() => router.push("/")}>
                <Text className="text-100 font-semibold"> Sign In</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

export default Signup;
