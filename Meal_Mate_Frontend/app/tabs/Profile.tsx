import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  MaterialIcon,
  ProfileIcon,
  LogoutIcon,
  SettingIcon,
  InfocircleIcon,
  AntDesignIcon,
} from "@/components/Icons";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
import type { Profile as ProfileRecord } from "@/services/api.types";

type MenuItemProps = {
  title: string;
  onPress: () => void;
  Icon: React.ComponentType<any>;
};

const ProfileMenuItem = ({ title, onPress, Icon }: MenuItemProps) => {
  return (
    <View className="px-5 py-2">
      <Pressable
        className="flex-row items-center rounded-xl border px-4 py-4 bg-100 border-100"
        onPress={onPress}
      >
        <Icon width={20} height={20} className="text-100" />

        <Text className="ml-3 flex-1 text-sm font-normal text-200">
          {title}
        </Text>

        <AntDesignIcon name="right" size={16} className="text-100" />
      </Pressable>
    </View>
  );
};

const Profile = () => {
  const [profileImage] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { signOut, user } = useAuth();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void api
        .getProfile()
        .then((data) => {
          if (active) setProfile(data);
        })
        .catch((error: unknown) => {
          if (active)
            Alert.alert(
              "Profile unavailable",
              error instanceof Error ? error.message : "Please try again.",
            );
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  // Logout Function
  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut();
            router.replace("/");
          } catch (error) {
            Alert.alert(
              "Logout failed",
              error instanceof Error ? error.message : "Please try again.",
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 bg-base">
          {/* Profile Header */}
          <View className="items-center justify-center border-b py-5 bg-100 border-300-tiny">
            {/* Profile Image */}
            <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-300-tiny bg-[#FFFAE2]">
              {profileImage ? (
                <Image
                  source={{ uri: profileImage }}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              ) : (
                <Image
                  source={require("../../assets/images/design-avatar.png")}
                  className="h-full w-full"
                  resizeMode="cover"
                />
              )}
            </View>

            {isLoading ? (
              <ActivityIndicator className="mt-10" />
            ) : (
              <Text className="pt-3 text-lg font-semibold text-100">
                {profile?.full_name ??
                  user?.user_metadata?.full_name ??
                  "Mess owner"}
              </Text>
            )}
          </View>

          {/* Profile Menu */}
          <View className="pt-5">
            <ProfileMenuItem
              title="Profile Information"
              Icon={ProfileIcon}
              onPress={() => router.push("/profile/profile_info")}
            />

            <ProfileMenuItem
              title="Settings"
              Icon={SettingIcon}
              onPress={() => router.push("/profile/setting")}
            />

            <ProfileMenuItem
              title="About App"
              Icon={InfocircleIcon}
              onPress={() => router.push("/profile/about")}
            />

            {/* Logout */}
            <Pressable
              className="mt-5 flex-row items-center justify-center py-3"
              onPress={handleLogout}
            >
              <LogoutIcon width={20} height={20} className="text-danger-600" />

              <Text className="ml-3 text-sm font-normal text-danger-600">
                Logout
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Profile;
