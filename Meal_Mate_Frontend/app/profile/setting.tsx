import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import { MaterialIcon, Octicon, SunIcon } from "@/components/Icons";

import { useTheme } from "../../context/ThemeContext";

const Setting = () => {
  const { theme, toggleTheme } = useTheme();

  const goBack = () => router.replace("/tabs/Profile");

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Header */}
        <View className="mb-5">
          <Pressable
            className="flex-row items-center px-5 py-4 bg-100 border-b border-300-tiny"
            onPress={goBack}
          >
            <MaterialIcon
              name="keyboard-arrow-left"
              size={32}
              className="text-100"
            />
            <Text className="ml-3 flex-1 text-center text-xl font-semibold text-100">
              Settings
            </Text>
          </Pressable>
        </View>

        {/* password_setting */}
        <View className="px-5 py-1">
          <View className="flex-row items-center rounded-xl border px-4 py-4 bg-100 border-100">
            <Octicon name="key" size={22} className="text-300" />
            <Text className="ml-3 flex-1 text-sm font-normal text-300">
              Password
            </Text>

            <Pressable
              className="flex-row items-center rounded-md px-3 py-2 bg-200"
              onPress={() => router.push("/profile/password")}
            >
              <Text className="text-xs text-100">Change</Text>
            </Pressable>
          </View>
        </View>

        {/* System_preferance_setting (theme) */}
        <View className="px-5 py-1">
          <View className="flex-row items-center rounded-xl border px-4 py-4 bg-100 border-100">
            <SunIcon width={24} height={24} className="text-300" />
            <Text className="ml-3 flex-1 text-sm font-normal text-300">
              System Preference
            </Text>

            <Pressable
              onPress={toggleTheme}
              className="flex-row items-center rounded-md pl-3 pr-1 py-2 bg-200"
            >
              <Text className="text-xs text-100">
                {theme === "dark" ? "Dark mode" : "System default"}
              </Text>
              <MaterialIcon
                name="keyboard-arrow-down"
                size={28}
                className="text-300"
              />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Setting;
