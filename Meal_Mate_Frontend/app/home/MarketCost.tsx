import { ActivityIndicator, Alert, View, Pressable, ScrollView } from 'react-native';
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useCallback, useMemo, useState } from 'react';

import { router, useFocusEffect } from 'expo-router';
import { MaterialIcon , SimpleLineIcon } from '@/components/Icons';
import { api } from '@/services/api';
import type { MarketPurchase, Member } from '@/services/api.types';
import { useMess } from '@/context/MessContext';

const MarketCost = () => {
  const [date, setDate] = useState(new Date());
  const [purchases, setPurchases] = useState<MarketPurchase[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { mess } = useMess();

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
          const [purchaseRows, memberRows] = await Promise.all([
            api.listMarketPurchases(mess.id),
            api.listMembers(mess.id),
          ]);
          if (!active) return;
          setPurchases(purchaseRows);
          setMembers(memberRows);
        } catch (error) {
          if (active) Alert.alert("Market data unavailable", error instanceof Error ? error.message : "Please try again.");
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

  const dateKey = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
  const marketItems = useMemo(
    () =>
      purchases
        .filter((purchase) => purchase.purchased_on === dateKey)
        .map((purchase) => ({
          id: purchase.id,
          name: members.find((member) => member.id === purchase.buyer_member_id)?.name ?? 'Unknown',
          date: purchase.purchased_on,
          product: purchase.product,
          cost: Number(purchase.amount),
        })),
    [dateKey, members, purchases],
  );
  const totalCost = marketItems.reduce((total, item) => total + item.cost, 0);

  //  Date
  const changeDate = (value: number) => {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + value);
    setDate(newDate);
  };

  // Format Date
  const formattedDate = date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <SafeAreaView className={`flex-1 bg-100 border-300-tiny`}>
      <ScrollView className={`flex-1 bg-base`} contentContainerStyle={{ paddingBottom: 100 }}>        
        <View className={` bg-base`}>
        
          <Pressable className="flex-row items-center border-b px-5 py-4 bg-100 border-300-tiny" onPress={() => router.push('../tabs/Home')} >
            <MaterialIcon name="keyboard-arrow-left" size={28} className="text-300" />
            <Text className={`ml-3 flex-1 text-center text-xl font-semibold text-100`}> Market Cost </Text>
          </Pressable>
        </View>

        {/* Daily Date */}
        <View className="px-5 pt-4 pb-2">
          <View className="flex-row items-center justify-between rounded-xl border px-3 py-3 bg-100 border-100">
            <Pressable onPress={() => changeDate(-1)}>
              <SimpleLineIcon name="arrow-left" size={18} className="text-300"/>
            </Pressable>

            <Text className="text-center text-sm font-normal text-200">{formattedDate}</Text>

            <Pressable onPress={() => changeDate(1)}>
              <SimpleLineIcon name="arrow-right" size={18} className="text-300" />
            </Pressable>

          </View>
        </View>

        {/* Market Cost List */}
        {isLoading ? (
          <ActivityIndicator className="py-10" />
        ) : marketItems.length === 0 ? (
          <View className="items-center justify-center px-5 py-10 ">
            <Text className={`text-lg bg-100 border-100`}> No market cost found </Text>
          </View>
        ) : (
          marketItems.map((member) => (

            <View key={member.id} className="mx-5 my-1 rounded-xl border border-100 bg-100">
              {/* Member */}
              <View className="px-4 pt-3">
                <Text className="text-xs text-100">
                  {member.date ? new Date(`${member.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "Unknown"}
                </Text>
                <Text className="pl-1 text-sm font-semibold text-100">{member.name || 'Unknown'}</Text>
              </View>

              <View className="mx-4 mt-2 h-[1px] bg-200 dark:bg-default-800" />

              {/* Product & Cost */}
              <View className="flex-row items-center justify-between px-4 py-3">
                <Text className="text-sm font-semibold text-100">{member.product || 'Unknown'}</Text>
                <Text className="text-sm font-semibold text-100">৳{member.cost.toLocaleString("en-BD")}</Text>
              </View>

            </View>
          ))
        )}

        
      </ScrollView>

      {/* Today's Total Cost */}
        <View className="flex-row items-center justify-between border-t border-300-tiny bg-100 px-5 py-5">
          <Text className="text-base font-semibold text-100">Today’s total cost</Text>
          <Text className="text-base font-semibold text-100">৳{totalCost.toLocaleString('en-BD')}</Text>

        </View>

    </SafeAreaView>
  );
};

export default MarketCost;