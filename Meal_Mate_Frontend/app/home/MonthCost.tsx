import { ActivityIndicator, Alert, View, Pressable, ScrollView } from 'react-native';
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useCallback, useMemo, useState } from 'react';

import { router, useFocusEffect } from 'expo-router';
import { Ionicon, MaterialIcon, SimpleLineIcon } from '@/components/Icons';
import { api } from '@/services/api';
import type { MarketPurchase, Member } from '@/services/api.types';
import { useMess } from '@/context/MessContext';

const normalizeDate = (dateStr: string) => {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  });
};

const MonthCost = () => {
  const [month, setMonth] = useState(new Date());
  const [expandedDates, setExpandedDates] = useState<{ [key: string]: boolean }>({});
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

  const changeMonth = (value: number) => {
    const newMonth = new Date(month);
    newMonth.setMonth(newMonth.getMonth() + value);
    setMonth(newMonth);
  };

  const formattedMonth = month.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`;
  const memberList = useMemo(
    () =>
      purchases
        .filter((purchase) => purchase.purchased_on.startsWith(monthKey))
        .map((purchase) => ({
          id: purchase.id,
          name: members.find((member) => member.id === purchase.buyer_member_id)?.name ?? 'Unknown',
          date: purchase.purchased_on,
          product: purchase.product,
          cost: Number(purchase.amount),
        })),
    [members, monthKey, purchases],
  );
  const totalCost = memberList.reduce((total, purchase) => total + purchase.cost, 0);

  const getDatesInMonth = (date: Date) => {
    const year = date.getFullYear();
    const monthIndex = date.getMonth();
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const dates = [];

    for (let i = 1; i <= lastDay; i++) {
      const d = new Date(year, monthIndex, i);
      dates.push(
        d.toLocaleDateString('en-US', {
          month: 'long',
          day: '2-digit',
          year: 'numeric',
        })
      );
    }
    return dates;
  };

  const groupByDate = (members: any[]) => {
    const grouped: { [key: string]: any[] } = {};
    members.forEach((member) => {
      const date = normalizeDate(member.date);
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(member);
    });
    return grouped;
  };

  const datesInMonth = getDatesInMonth(month);
  const groupedMembers = groupByDate(memberList);

  const toggleDate = (date: string) => {
    setExpandedDates((prev) => ({
      ...prev,
      [date]: !prev[date],
    }));
  };

  return (
    <SafeAreaView className={`flex-1 bg-100 border-300-tiny`}>
      <ScrollView className={`flex-1 bg-base`} contentContainerStyle={{ paddingBottom: 100 }}>        
        <View className={` bg-base`}>
          
          <Pressable className="flex-row items-center border-b px-5 py-4 mb-2 bg-100 border-300-tiny" onPress={() => router.push('../tabs/Home')} >
            <MaterialIcon name="keyboard-arrow-left" size={32} className="text-300" />
            <Text className={`ml-3 flex-1 text-center text-xl font-semibold text-200`}> Month Cost </Text>
            <View style={{ width: 32 }} />
          </Pressable>
        </View>

        {/* Month  */}
        <View className="mx-5 mb-3 mt-4">
          <View className="flex-row items-center justify-between rounded-xl border px-3 py-3 bg-100 border-100">
            <Pressable onPress={() => changeMonth(-1)}>
              <SimpleLineIcon name="arrow-left" size={18} className="text-300" />
            </Pressable>

            <Text className={`font-semibold text-200`}> {formattedMonth} </Text>

            <Pressable onPress={() => changeMonth(1)}>
              <SimpleLineIcon name="arrow-right" size={18} className="text-300" />
            </Pressable>
          </View>
        </View>


        {/* Daily Cost List */}
        {isLoading ? (
        <ActivityIndicator className="py-10" />
        ) : datesInMonth.map(date => {
        const dayData = groupedMembers[date] || [];
        const isExpanded = !!expandedDates[date];

        const dayTotal = dayData.reduce(
            (sum, item) => sum + Number(item.cost || 0),
            0
        );

        return (
            <View key={date} className="mx-5 mb-3">
            <View className="overflow-hidden rounded-xl bg-200 p-3">

                <Pressable onPress={() => toggleDate(date)} className="flex-row items-center justify-between px-1 py-2">
                <Text className="text-sm font-semibold text-200">{date}</Text>
                <Ionicon name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} className="text-300" />
                </Pressable>

                {/* Product Information */}
                {isExpanded && (
                <View className="px-1 pb-1">
                    {dayData.length > 0 ? (
                    <>
                        {dayData.map((member, index) => (
                        <View key={member.id || index} className="mb-1 rounded-xl border bg-100 border-100">
                            <View className="px-3 pt-3">
                            <Text className="text-xs font-medium text-100">{member.name || 'Unknown'}</Text>
                            </View>

                            <View className="mx-3 mt-2 h-[1px] bg-gray-200" />

                            <View className="flex-row items-center justify-between px-3 py-2">
                            <Text className="text-xs font-medium text-100">{member.product || 'Unknown'}</Text>

                            <Text className="text-xs font-semibold text-100">৳{Number(member.cost || 0).toLocaleString()}</Text>
                            </View>
                        </View>
                        ))}

                        {/* Daily Total cost */}
                        <View className="px-2 py-1">
                        <Text className="text-right text-xs font-bold text-100">Cost - ৳{dayTotal.toLocaleString()}</Text>
                        </View>
                    </>
                    ) : (
                    <View className="rounded-lg px-2">
                        <Text className="text-xs italic text-300">No market cost for this day</Text>
                    </View>
                    )}
                </View>
                )}
            </View>
            </View>
        );
        })}

      </ScrollView>

      {/* Month's Total Cost */}
                
                <View className="flex-row items-center justify-between border-t border-300-tiny bg-100 px-5 py-4">
                <Text className="text-base font-semibold text-100">Total cost</Text>
                <Text className="text-base font-semibold text-100">৳{totalCost.toLocaleString('en-BD')}</Text>
                </View>


      </SafeAreaView>
    );
   };

export default MonthCost;
