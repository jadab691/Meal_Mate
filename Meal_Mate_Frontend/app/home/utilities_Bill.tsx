import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, View, Pressable, ScrollView } from 'react-native';
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { api } from '@/services/api';
import type { Member, UtilityBill, UtilityMemberDue, UtilityType } from '@/services/api.types';
import { useMess } from '@/context/MessContext';

const Utilities_Bill = () => {
  const { month: monthParam } = useLocalSearchParams<{ month?: string }>();
  const initialMonth = typeof monthParam === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(monthParam)
    ? new Date(`${monthParam}T00:00:00`)
    : new Date();
  const [month, setMonth] = useState(initialMonth);
  const [dues, setDues] = useState<UtilityMemberDue[]>([]);
  const [bills, setBills] = useState<UtilityBill[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [types, setTypes] = useState<UtilityType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { mess } = useMess();
  const { isDark } = useTheme();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        if (!mess) {
          setIsLoading(false);
          return;
        }
        setIsLoading(true);
        try {
          const [dueRows, billRows, memberRows, typeRows] = await Promise.all([
            api.listUtilityDues(mess.id),
            api.listUtilityBills(mess.id),
            api.listMembers(mess.id),
            api.listUtilityTypes(mess.id),
          ]);
          if (!active) return;
          setDues(dueRows);
          setBills(billRows);
          setMembers(memberRows);
          setTypes(typeRows);
        } catch (error) {
          if (active) Alert.alert("Utility shares unavailable", error instanceof Error ? error.message : "Please try again.");
        } finally {
          if (active) setIsLoading(false);
        }
      };
      void load();
      return () => {
        active = false;
      };
    }, [mess]),
  );

  const monthStart = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-01`;
  const billsById = useMemo(() => new Map(bills.map((bill) => [bill.id, bill])), [bills]);
  const visibleDues = dues.filter((due) => billsById.get(due.utility_bill_id)?.bill_month === monthStart);
  const totalShare = visibleDues.reduce((total, due) => total + Number(due.amount_due), 0);
  const formatMonth = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const changeMonth = (amount: number) => {
    setMonth((current) => {
      const next = new Date(current);
      next.setDate(1);
      next.setMonth(next.getMonth() + amount);
      return next;
    });
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/tabs/Standing?tab=utilities');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 35 }}
      >
        {/* Header */}
        <View className="mb-5">
          <Pressable
            className="flex-row items-center border-b border-100 bg-100 px-5 py-5"
            onPress={handleBack}
          >
            <MaterialIcons
              name="arrow-back-ios"
              size={20}
              color={isDark ? '#FAFAFA' : '#52525B'}
            />

            <Text className="ml-3 flex-1 text-center text-base font-semibold text-100">
              Utilities Bill
            </Text>

            <View className="w-5" />
          </Pressable>
        </View>

        <View className="mx-6 mb-4 flex-row items-center justify-between rounded-xl border border-100 bg-100 px-4 py-4">
          <Pressable onPress={() => changeMonth(-1)}>
            <MaterialIcons name="keyboard-arrow-left" size={26} color={isDark ? '#FAFAFA' : '#52525B'} />
          </Pressable>
          <Text className="font-semibold text-100">{formatMonth}</Text>
          <Pressable onPress={() => changeMonth(1)}>
            <MaterialIcons name="keyboard-arrow-right" size={26} color={isDark ? '#FAFAFA' : '#52525B'} />
          </Pressable>
        </View>
        <View className="mx-6 mb-4 rounded-xl bg-100 p-4">
          <Text className="text-sm text-300">
            Allocated member shares: ৳{totalShare.toLocaleString('en-BD', { maximumFractionDigits: 2 })}
          </Text>
          <Text className="mt-1 text-xs text-300">
            Payments reduce the combined monthly balance; utility shares are not marked paid separately.
          </Text>
        </View>

        {isLoading ? (
          <ActivityIndicator className="py-10" />
        ) : visibleDues.length === 0 ? (
          <Text className="mx-6 rounded-xl bg-100 p-6 text-center text-300">
            No utility shares have been allocated for this month.
          </Text>
        ) : (
        visibleDues.map((due) => {
          const bill = billsById.get(due.utility_bill_id);
          const type = types.find((item) => item.id === bill?.utility_type_id);
          const member = members.find((item) => item.id === due.member_id);
          return (
          <View key={due.id} className="mx-6 mb-2 flex-row items-center justify-between rounded-xl border border-100 bg-100 px-3 py-3">
            <View className="flex-1">
              <Text className="text-[11px] text-200">{type?.name ?? "Utility"}</Text>
              <Text className="text-sm font-medium text-100">{member?.name ?? "Member"}</Text>
            </View>
            <Text className="text-base font-semibold text-100">
              ৳{Number(due.amount_due).toLocaleString('en-BD', { maximumFractionDigits: 2 })}
            </Text>
          </View>
          );
        })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Utilities_Bill;
