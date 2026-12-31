import GridBackground from "@/components/GridBackground";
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
import { MaterialCommunityIcon, Ionicon } from "@/components/Icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import AuthMark from "../assets/images/auth-mark.svg";

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { signIn } = useAuth();

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Required", "Enter your email and password.");
      return;
    }

    setIsSubmitting(true);
    try {
      await signIn(email.trim().toLowerCase(), password);
    } catch (error) {
      Alert.alert(
        "Sign in failed",
        error instanceof Error
          ? error.message
          : "Please check your details and try again.",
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
        <ScrollView>
          <View className="flex-row items-center justify-center py-4">
            <Text className="text-2xl font-semibold text-100">Log In</Text>
          </View>

          {/* Welcome Back Section and logo */}
          <View className="mt-5 items-center justify-center py-5">
            <View className="items-center justify-center">
              <AuthMark width={70} height={70} />
              <View className="items-center justify-center py-3">
                <Text className="mt-2 text-[28px] font-semibold text-100-light">
                  Welcome Back!
                </Text>
                <Text className="text-sm text-300">
                  Log in to continue your mess management
                </Text>
              </View>
            </View>
          </View>

          {/* Email & password section */}
          <View className="mx-8  py-2">
            <View className=" py-3">
              <Text className="text-base font-semibold text-200">Email</Text>
              <View className="flex-row items-center rounded-xl border border-200-input">
                <MaterialCommunityIcon
                  className="pl-4 text-300"
                  name="email-outline"
                  size={18}
                />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="example@gmail.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  className="flex-1 px-3 py-4 text-300 placeholder:text-300"
                />
              </View>
            </View>

            <View className="py-2">
              <Text className="text-base font-semibold text-200">Password</Text>

              {/* Input + Eye-Icon*/}
              <View className="flex-row items-center rounded-xl border border-200-input">
                <MaterialCommunityIcon
                  className="pl-4 text-300"
                  name="lock-outline"
                  size={18}
                />
                <TextInput
                  placeholder="************"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                  autoComplete="password"
                  className="flex-1 px-3 py-4 text-300 placeholder:text-300"
                />

                <TouchableOpacity
                  className="px-4 py-3"
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicon
                    name={showPassword ? "eye-outline" : "eye-off-outline"}
                    size={20}
                    className="text-300"
                  />
                </TouchableOpacity>
              </View>
              <Pressable
                className="self-end py-2"
                onPress={() => router.push("/forgot-password")}
              >
                <Text className="text-right text-base text-100">
                  Forgot Password?
                </Text>
              </Pressable>
            </View>

            {/* Button section */}
            <View className=" py-5">
              <Pressable
                className="mt-5 rounded-[10px] bg-black px-4 py-4"
                onPress={handleSignIn}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color={theme === "dark" ? "#18181B" : "#FFFFFF"} />
                ) : (
                  <Text className="text-center text-lg font-bold text-inverted">
                    Sign In
                  </Text>
                )}
              </Pressable>
            </View>
            <Text className="text-center text-base text-300">
              Don’t have any account?
              <Text
                className="text-100 font-bold"
                onPress={() => router.push("/signup")}
              >
                {" "}
                Sign Up{" "}
              </Text>
            </Text>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>

        <Pressable
          onPress={toggleTheme}
          className="mx-8 my-5 rounded-xl bg-200 py-4"
        >
          <Text className="text-center text-base font-bold text-100">
            {theme === "light"
              ? "Switch to Dark Mode"
              : "Switch to Light Mode"}
          </Text>
        </Pressable>
      </SafeAreaView>

    </View>
  );
};

export default Login;
