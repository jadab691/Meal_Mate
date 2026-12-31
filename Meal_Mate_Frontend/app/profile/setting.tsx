import { router } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AntDesignIcon,
  MaterialIcon,
  Octicon,
  SunIcon,
} from "@/components/Icons";

import { useTheme } from "../../context/ThemeContext";

const Setting = () => {
  const { theme, toggleTheme } = useTheme();

  const goBack = () => router.replace("/tabs/Profile");

  return (
    <SafeAreaView className="flex-1 bg-100 border-300-tiny">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Header */}
        <View className="mb-6">
          <Pressable
            className="flex-row items-center px-5 py-4 pb-5 bg-100 border-b border-300-tiny"
            onPress={goBack}
          >
            <AntDesignIcon name="left" size={28} className="text-100" />
            <Text className="ml-3 flex-1 text-center text-xl font-semibold text-100">
              Settings
            </Text>
          </Pressable>
        </View>

        {/* password_setting */}
        <View className="px-5 pb-3">
          <View className="flex-row items-center rounded-xl border px-[18px] py-4 bg-100 border-100">
            <Octicon name="key" size={20} className="text-300" />
            <Text className="ml-3 flex-1 text-sm font-normal text-300">
              Password
            </Text>

            <Pressable
              className="flex-row items-center rounded-md px-[10px] py-[6px] bg-200"
              onPress={() => router.push("/profile/password")}
            >
              <Text className="text-xs text-100">Change</Text>
            </Pressable>
          </View>
        </View>

        {/* System_preferance_setting (theme) */}
        <View className="px-5 ">
          <View className="flex-row items-center rounded-xl border px-[18px] py-4 bg-100 border-100">
            <SunIcon width={20} height={20} className="text-300" />
            <Text className="ml-3 flex-1 text-sm font-normal text-300">
              System Preference
            </Text>

            <Pressable
              onPress={toggleTheme}
              className="flex-row items-center rounded-md px-[10px] py-[6px] bg-200"
            >
              <Text className="text-xs text-100">System default</Text>
              <MaterialIcon
                name="keyboard-arrow-down"
                size={14}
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
