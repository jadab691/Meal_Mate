import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AntDesignIcon,
  FeatherIcon,
  MaterialCommunityIcon,
  MaterialIcon,
  ProfileIcon,
} from "@/components/Icons";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
import { supabase } from "@/utils/supabase";
import { isDemoMode } from "@/services/demoData";

type Field = "name" | "email" | "phone";

interface EditButtonProps {
  field: Field;
  activeField: Field | null;
  onToggle: (field: Field) => void;
}

const EditButton = ({ field, activeField, onToggle }: EditButtonProps) => (
  <Pressable onPress={() => onToggle(field)} hitSlop={10}>
    {activeField === field ? (
      <MaterialIcon name="check" size={18} className="text-100" />
    ) : (
      <AntDesignIcon name="edit" size={18} className="text-300" />
    )}
  </Pressable>
);

const ProfileInfo = () => {
  const [editField, setEditField] = useState<Field | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        try {
          const profile = await api.getProfile();
          if (!active) return;
          setName(profile.full_name);
          setPhone(profile.phone ?? "");
          setEmail(user?.email ?? "");
        } catch (error) {
          if (active)
            Alert.alert(
              "Profile unavailable",
              error instanceof Error ? error.message : "Please try again.",
            );
        } finally {
          if (active) setIsLoading(false);
        }
      };
      void load();
      return () => {
        active = false;
      };
    }, [user]),
  );

  const toggleEdit = async (field: Field) => {
    if (editField !== field) {
      setEditField(field);
      return;
    }
    try {
      if (field === "name") {
        await api.updateProfile({ full_name: name.trim() });
      } else if (field === "phone") {
        await api.updateProfile({ phone: phone.trim() || null });
      } else if (email.trim() && email.trim() !== user?.email) {
        if (isDemoMode) {
          Alert.alert("Demo mode", "Email change is simulated in demo mode.");
        } else {
          const { error } = await supabase.auth.updateUser({
            email: email.trim().toLowerCase(),
          });
          if (error) throw error;
          Alert.alert(
            "Check your email",
            "Confirm the address change using the link we sent you.",
          );
        }
      }
      setEditField(null);
    } catch (error) {
      Alert.alert(
        "Could not save profile",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/tabs/Profile");

  return (
    <SafeAreaView className="flex-1 bg-100 border-300-tiny">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1 bg-base"
          contentContainerStyle={{ paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View className="mb-6">
            <Pressable
              className="flex-row items-center px-5 pb-5 py-4 bg-100 border-b border-300-tiny"
              onPress={goBack}
            >
              <AntDesignIcon name="left" size={28} className="text-100" />
              <Text className="ml-3  flex-1 text-center text-xl font-semibold text-100">
                Profile Information
              </Text>
            </Pressable>
          </View>

          {isLoading && <ActivityIndicator className="mb-5" />}

          {/* Name_section_profile_info */}
          <View className="px-5">
            <Text className="mb-2 text-sm font-normal text-300">Full Name</Text>
            <View className="flex-row items-center rounded-xl border px-[18px] py-4 bg-100 border-200-input">
              <ProfileIcon width={18} height={18} className="text-300" />

              {editField === "name" ? (
                <TextInput
                  className="ml-[6px] flex-1 text-base text-100"
                  value={name}
                  onChangeText={setName}
                  onSubmitEditing={() => setEditField(null)}
                  autoCapitalize="words"
                  autoFocus
                />
              ) : (
                <Text className="ml-[6px] flex-1 text-base font-normal text-300">
                  {name}
                </Text>
              )}

              <EditButton
                field="name"
                activeField={editField}
                onToggle={toggleEdit}
              />
            </View>
          </View>

          {/* Email_section--profile_info */}
          <View className="px-5 pt-4">
            <Text className="mb-2 text-sm font-normal text-300">Email</Text>
            <View className="flex-row items-center rounded-xl border px-[18px] py-4 bg-100 border-200-input">
              <MaterialCommunityIcon
                name="email-outline"
                size={18}
                className="text-300"
              />

              {editField === "email" ? (
                <TextInput
                  className="ml-[6px] flex-1 text-base text-100"
                  value={email}
                  onChangeText={setEmail}
                  onSubmitEditing={() => setEditField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoFocus
                />
              ) : (
                <Text className="ml-[6px] flex-1 text-base font-normal text-300">
                  {email}
                </Text>
              )}

              <EditButton
                field="email"
                activeField={editField}
                onToggle={toggleEdit}
              />
            </View>
          </View>

          {/* Phone_section--profile_info */}
          <View className="px-5 pt-4">
            <Text className="mb-2 text-sm font-normal text-300">
              Phone Number
            </Text>
            <View className="flex-row items-center rounded-xl border px-[18px] py-4 bg-100 border-200-input">
              <FeatherIcon name="phone" size={18} className="text-300" />

              {editField === "phone" ? (
                <TextInput
                  className="ml-[6px] flex-1 text-base text-100"
                  value={phone}
                  onChangeText={setPhone}
                  onSubmitEditing={() => setEditField(null)}
                  keyboardType="phone-pad"
                  autoFocus
                />
              ) : (
                <Text className="ml-[6px] flex-1 text-base font-normal text-300">
                  {phone}
                </Text>
              )}

              <EditButton
                field="phone"
                activeField={editField}
                onToggle={toggleEdit}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default ProfileInfo;
