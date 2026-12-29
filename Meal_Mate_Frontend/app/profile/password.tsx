
import React, { useState } from 'react';
import {
  View,
  Pressable,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '@/context/AuthContext';

import {
  MaterialIcon,
  Ionicon,
  MaterialCommunityIcon,
} from '@/components/Icons';

const Password = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const { isDark } = useTheme();
  const { updatePassword } = useAuth();

  const handleUpdatePassword = async () => {
    if (!currentPassword.trim() || !newPassword.trim()) {
      Alert.alert('Required Fields', 'Please fill in all fields.');
      return;
    }

    // Prevent using the same password
    if (currentPassword === newPassword) {
      Alert.alert(
        'Invalid Password',
        'New password must be different from your current password.'
      );
      return;
    }

    if (newPassword.length < 10) {
      Alert.alert('Password too short', 'Use at least 10 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Success', 'Password updated successfully.', [
        { text: 'OK', onPress: () => router.replace('/profile/setting') },
      ]);
    } catch (error) {
      Alert.alert(
        'Could not update password',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 bg-base">

          {/* Header */}
          <View className="mb-4">
            <Pressable
              className="flex-row items-center px-5 py-4 bg-100 border-b border-300-tiny"
              onPress={() => router.replace('/profile/setting')}
            >
              <MaterialIcon
                name="keyboard-arrow-left"
                size={32}
                className="text-200"
              />

              <Text
                className={`ml-3 flex-1 text-center text-xl font-semibold ${
                  isDark ? 'text-white' : 'text-[#18181B]'
                }`}
              >
                Password Change
              </Text>
            </Pressable>
          </View>

          {/* Current Password */}
          <View className="px-5 pt-4">
            <Text className="mb-2 text-base font-semibold text-100">
              Current Password
            </Text>

            <View className="flex-row items-center rounded-xl border bg-100 border-200-input">
              <MaterialCommunityIcon
                name="lock-outline"
                size={20}
                className="ml-3 text-200"
              />

              <TextInput
                placeholder="*********"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrentPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                returnKeyType="next"
                className="flex-1 px-3 py-5 placeholder:text-300 text-200"
              />

              <TouchableOpacity
                className="px-4 py-3"
                onPress={() =>
                  setShowCurrentPassword((prev) => !prev)
                }
                activeOpacity={0.7}
              >
                <Ionicon
                  name={
                    showCurrentPassword
                      ? 'eye-outline'
                      : 'eye-off-outline'
                  }
                  size={20}
                  className="text-200"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* New Password */}
          <View className="px-5 pt-4">
            <Text className="mb-2 text-base font-semibold text-100">
              New Password
            </Text>

            <View className="flex-row items-center rounded-xl border bg-100 border-200-input">
              <MaterialCommunityIcon
                name="lock-outline"
                size={20}
                className="ml-3 text-200"
              />

              <TextInput
                placeholder="*********"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNewPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={handleUpdatePassword}
                className="flex-1 px-3 py-5 placeholder:text-300 text-200"
              />

              <TouchableOpacity
                className="px-4 py-3"
                onPress={() =>
                  setShowNewPassword((prev) => !prev)
                }
                activeOpacity={0.7}
              >
                <Ionicon
                  name={
                    showNewPassword
                      ? 'eye-outline'
                      : 'eye-off-outline'
                  }
                  size={20}
                  className="text-200"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Update Password Button */}
          <View className="mx-5 pt-6">
            <Pressable
              className="mt-1 rounded-xl border border-default-900 bg-black px-4 py-5"
              onPress={handleUpdatePassword}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color={isDark ? "#18181B" : "#FFFFFF"} />
              ) : (
                <Text className="text-center text-lg font-bold text-inverted">
                  Update Password
                </Text>
              )}
            </Pressable>
          </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default Password;
