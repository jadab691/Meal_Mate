import { ActivityIndicator, Alert, View, Pressable, ScrollView } from 'react-native';
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useCallback, useMemo, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';




import { MaterialIcon , SimpleLineIcon , BreakfastIcon, LunchIcon , DinnerIcon} from '@/components/Icons';
import { api } from '@/services/api';
import type { DailyMeal, GuestMeal, Member } from '@/services/api.types';
import { useMess } from '@/context/MessContext';

const AllMeals = () => {
  const [date, setDate] = useState(new Date());
  const { mess } = useMess();
  const [members, setMembers] = useState<Member[]>([]);
  const [dailyMeals, setDailyMeals] = useState<DailyMeal[]>([]);
  const [guestMeals, setGuestMeals] = useState<GuestMeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
          const [memberRows, mealRows, guestRows] = await Promise.all([
            api.listMembers(mess.id),
            api.listDailyMeals(mess.id),
            api.listGuestMeals(mess.id),
          ]);
          if (!active) return;
          setMembers(memberRows.filter((member) => member.is_active));
          setDailyMeals(mealRows);
          setGuestMeals(guestRows);
        } catch (error) {
          if (active) Alert.alert("Meals unavailable", error instanceof Error ? error.message : "Please try again.");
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

  const memberList = useMemo(() => {
    return members.map((member) => {
      const meal = dailyMeals.find((row) => row.member_id === member.id && row.meal_date === dateKey);
      const guest = guestMeals
        .filter((row) => row.host_member_id === member.id && row.meal_date === dateKey)
        .reduce((total, row) => total + Number(row.meal_count), 0);
      return {
        id: member.id,
        name: member.name,
        breakfast: Number(Boolean(meal?.breakfast)),
        lunch: Number(Boolean(meal?.lunch)),
        dinner: Number(Boolean(meal?.dinner)),
        guest,
      };
    });
  }, [dateKey, dailyMeals, guestMeals, members]);

  // Calculate all memberss 
  const totals = memberList.reduce(
    (acc, member) => {
      acc.breakfast += Number(member.breakfast || 0);
      acc.lunch += Number(member.lunch || 0);
      acc.dinner += Number(member.dinner || 0);
      acc.guest += Number(member.guest || 0);
      return acc;
    },
    { breakfast: 0, lunch: 0, dinner: 0, guest: 0 }
  );

  const grandTotal = totals.breakfast + totals.lunch + totals.dinner + totals.guest;

  // Change Daily Date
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
      <ScrollView className={`flex-1 bg-base `} contentContainerStyle={{ paddingBottom: 100 }}>        
        <View className={` bg-base `}>
    
          <Pressable className="flex-row items-center border-b px-5 py-4 bg-100 border-300-tiny" onPress={() => router.push('../tabs/Home')} >
          <MaterialIcon name="keyboard-arrow-left" size={32} className='text-300' />
          <Text className={`ml-3 flex-1 text-center text-xl font-semibold text-100`}>
            All Meals
          </Text>
        </Pressable>
      </View>

      {/* Daily Date */}
      <View className="mt-4 px-5 py-2">
        <View className="flex-row items-center justify-between rounded-xl border px-3 py-3 bg-100 border-100">
          <Pressable onPress={() => changeDate(-1)}>
            <SimpleLineIcon name="arrow-left" size={18} className='text-300'/>
          </Pressable>

          <Text className="text-center text-sm font-normal text-200">
            {formattedDate}
          </Text>

          <Pressable onPress={() => changeDate(1)}>
            <SimpleLineIcon name="arrow-right" size={18} className="text-300"/>
          </Pressable>
        </View>
      </View>


      {/* Meal List */}
      {isLoading ? (
        <View className="items-center justify-center px-5 py-10"><ActivityIndicator /></View>
      ) : memberList.length === 0 ? (
        <View className="flex-1 items-center justify-center px-5">
          <Text className={`text-lg bg-100 border-100`}>No members found</Text>
        </View>
      ) : (
        memberList.map((member: any, index: number) => {
          const total =
            Number(member.breakfast || 0) +
            Number(member.lunch || 0) +
            Number(member.dinner || 0) +
            Number(member.guest || 0);

          return (
            <View
              key={member.id || `member-${index}`}
              className="mx-5 my-1 rounded-xl border bg-100 border-100">
              {/* Member */}
              <View className="flex-row items-center justify-between px-4 py-4">
                <Text className="text-base font-semibold text-100">{member.name || 'Unknown'}</Text>
                <View>
                  <Text className="text-center text-lg font-semibold text-100">{total}</Text>
                  <Text className="text-center text-[10px] font-semibold text-200">Meals</Text>
                </View>
              </View>

              <View className="mx-5 h-[1px] bg-200" />

              {/* Meal Details */}
              <View className="flex-row items-center justify-between px-4 py-3">
                <View className="flex-row items-center">
                  <BreakfastIcon width={16} height={16} className="text-300"/>
                  <Text className="pl-1 text-[11px] text-200">
                    Breakfast: {Number(member.breakfast || 0)}
                  </Text>
                </View>

                <View className="flex-row items-center">
                  <LunchIcon width={16} height={16} className="text-300"/>
                  <Text className="pl-1 text-[11px] text-200">
                    Lunch: {Number(member.lunch || 0)}
                  </Text>
                </View>

                <View className="flex-row items-center">
                  <DinnerIcon width={16} height={16} className="text-300"/>
                  <Text className="pl-1 text-[11px] text-200">
                    Dinner: {Number(member.dinner || 0)}
                  </Text>
                </View>
              </View>
            </View>
          );
        })
      )}

      
    </ScrollView>

    {memberList.length > 0 && (
        <View className="mt-4 border-t border-300-tiny bg-100 px-4">
          {/* Meal Counts */}
          <View className="mx-3 flex-row items-center justify-between py-4">
            <View className="flex-row items-center">
              <BreakfastIcon width={20} height={20} className="text-300"/>
              <Text className="pl-1 text-xs text-200">Breakfast:{" "}
                <Text className="font-bold text-100">{totals.breakfast}</Text>
              </Text>
            </View>

            <View className="flex-row items-center">
              <LunchIcon width={20} height={20} className="text-300"/>
              <Text className="pl-1 text-xs text-200">Lunch:{" "}
                <Text className="font-bold text-100">{totals.lunch}</Text>
              </Text>
            </View>

            <View className="flex-row items-center">
              <DinnerIcon width={20} height={20} className="text-300"/>
              <Text className="pl-1 text-xs text-200">Dinner:{" "}
                <Text className="font-bold text-100">{totals.dinner}</Text>
              </Text>
            </View>
          </View>

          {/* Divider */}
          <View className="mx-3 h-[1px] bg-300-tiny" />

          {/* Today's Total Meals */}
          <View className="mx-3 flex-row items-center justify-between py-4">
            <Text className="text-lg font-semibold text-100">Today’s total meals</Text>
            <Text className="text-lg font-bold text-100">
              {grandTotal}
            </Text>
          </View>
        </View>
      )}

    </SafeAreaView>
  );
};

export default AllMeals;