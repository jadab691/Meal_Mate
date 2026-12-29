import { Checkbox } from 'expo-checkbox'
import { useCallback, useState } from 'react'
import { Alert, ActivityIndicator, Pressable, ScrollView, View } from 'react-native'
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context'
import GuestModal from "./GuestModal"
import { router, useFocusEffect } from 'expo-router'
import { useTheme } from "../../context/ThemeContext"
import { Ionicon , SimpleLineIcon,  } from '@/components/Icons';
import { api } from '@/services/api';
import type { DailyMeal, GuestMeal, Member } from '@/services/api.types';
import { useMess } from '@/context/MessContext';

type MealChoice = {
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
};

const Meal = () => {
  const { isDark } = useTheme();
  const { mess } = useMess();
  const [date, setDate] = useState(new Date());
  const [members, setMembers] = useState<Member[]>([]);
  const [dailyMeals, setDailyMeals] = useState<DailyMeal[]>([]);
  const [guestMeals, setGuestMeals] = useState<GuestMeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyKeys, setBusyKeys] = useState<string[]>([]);
  const dateKey = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  const [showGuest, setShowGuest] = useState(false);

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
          if (active) {
            Alert.alert("Could not load meals", error instanceof Error ? error.message : "Please try again.");
          }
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

  const changeDate = (day: number) => {
    const newDate = new Date(date);
    newDate.setDate(date.getDate() + day);
    setDate(newDate);
  };

  const formattedDate = date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const getMealRecord = (memberId: string) =>
    dailyMeals.find((meal) => meal.member_id === memberId && meal.meal_date === dateKey);

  const getChoice = (memberId: string): MealChoice => {
    const record = getMealRecord(memberId);
    return {
      breakfast: record?.breakfast ?? false,
      lunch: record?.lunch ?? false,
      dinner: record?.dinner ?? false,
    };
  };

  const getGuestCount = (memberId: string) =>
    guestMeals
      .filter((guest) => guest.host_member_id === memberId && guest.meal_date === dateKey)
      .reduce((total, guest) => total + Number(guest.meal_count), 0);

  const updateMeal = async (memberId: string, meal: keyof MealChoice) => {
    if (!mess) return;
    const busyKey = `${memberId}:${dateKey}`;
    if (busyKeys.includes(busyKey)) return;
    const current = getMealRecord(memberId);
    const nextValue = !Boolean(current?.[meal]);
    setBusyKeys((previous) => [...previous, busyKey]);
    try {
      if (current) {
        const saved = await api.updateDailyMeal(current.id, { [meal]: nextValue });
        setDailyMeals((previous) => previous.map((row) => row.id === saved.id ? saved : row));
      } else {
        const saved = await api.createDailyMeal({
          mess_id: mess.id,
          member_id: memberId,
          meal_date: dateKey,
          [meal]: nextValue,
        });
        setDailyMeals((previous) => [...previous, saved]);
      }
    } catch (error) {
      Alert.alert("Could not save meal", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusyKeys((previous) => previous.filter((key) => key !== busyKey));
    }
  };

  const handleAddGuest = async (memberId: string | null, mealCount: number) => {
    if (!mess || memberId === null) return;
    try {
      const saved = await api.createGuestMeal({
        mess_id: mess.id,
        host_member_id: memberId,
        meal_date: dateKey,
        meal_count: mealCount,
      });
      setGuestMeals((previous) => [...previous, saved]);
      setShowGuest(false);
    } catch (error) {
      Alert.alert("Could not save guest meals", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const monthPrefix = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-`;

  const memberMonthlyTotals = members.map((member) => {
    const records = dailyMeals.filter(
      (row) => row.member_id === member.id && row.meal_date.startsWith(monthPrefix),
    );
    const guests = guestMeals.filter(
      (row) => row.host_member_id === member.id && row.meal_date.startsWith(monthPrefix),
    );
    return {
      ...member,
      breakfast: records.filter((row) => row.breakfast).length,
      lunch: records.filter((row) => row.lunch).length,
      dinner: records.filter((row) => row.dinner).length,
      guest: guests.reduce((total, row) => total + Number(row.meal_count), 0),
    };
  });

  const totalMeals = memberMonthlyTotals.reduce(
    (total, member) => total + member.breakfast + member.lunch + member.dinner + member.guest,
    0,
  );
  const dailyTotalMeals = members.reduce((total, member) => {
    const choice = getChoice(member.id);
    return (
      total +
      Number(choice.breakfast) +
      Number(choice.lunch) +
      Number(choice.dinner) +
      getGuestCount(member.id)
    );
  }, 0);

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView className="flex-1 bg-base" contentContainerStyle={{ paddingBottom: 100 }}>
        <View className="flex-1 bg-base">

          <View className="mb-2">
            <View className="flex-row items-center border-b border-300-tiny bg-100 px-5 py-4">
              <Text className="flex-1 text-center text-xl font-semibold text-100">Meals</Text>
            </View>
          </View>

          <View>
            {/* Total meal */}
            <View className="px-5 py-2">
              <Pressable
                className="flex-row items-center rounded-xl border border-100 bg-100 px-4 py-4"
                onPress={() => router.push("/meal-record")}
              >
                <Text className="flex-1 text-base font-normal text-300">Current Month Total Meals</Text>
                <Text className="mr-4 text-xl font-bold text-100">{totalMeals}</Text>
                <SimpleLineIcon name="arrow-right" size={18} className="text-default-700 dark:text-white" />
              </Pressable>
            </View>

            {/* Date and add-guest */}
            <View className="flex-row items-center px-5 py-1">
              <View className="mr-3 flex-1 flex-row items-center justify-between rounded-xl border border-100 bg-100 px-3 py-3">
                <Pressable onPress={() => changeDate(-1)} accessibilityLabel="Previous day">
                  <SimpleLineIcon name="arrow-left" size={18} className="text-default-700 dark:text-white" />
                </Pressable>

                <Text className="mx-1 text-center text-sm font-semibold text-200">{formattedDate}</Text>

                <Pressable onPress={() => changeDate(1)} accessibilityLabel="Next day">
                  <SimpleLineIcon name="arrow-right" size={18} className="text-default-700 dark:text-white" />
                </Pressable>
              </View>

              <Pressable className="flex-row items-center rounded-xl border border-100 bg-100 px-3 py-3" onPress={() => setShowGuest(true)}>
                <Ionicon name="add" size={20} className="text-default-700 dark:text-white" />
                <Text className="pl-1 text-base font-semibold text-100">Guest</Text>
              </Pressable>
            </View>

            {/* Meal checkbox */}
            <View className="px-5 py-2">
              <View className="rounded-xl border border-100 bg-100">
                <View className="flex-row items-center border-b border-100 py-3">
                  <Text className="flex-1 pl-4 text-base font-semibold text-100-light">Member</Text>

                  <Text className="w-12 text-center text-base font-semibold text-100-light">B</Text>
                  <Text className="w-12 text-center text-base font-semibold text-100-light">L</Text>
                  <Text className="w-12 text-center text-base font-semibold text-100-light">D</Text>
                  <Text className="w-16 text-center text-base font-semibold text-100-light">Total</Text>
                </View>



            {/* Member */}
            <View className="mx-4 flex-col items-center py-1">
              {isLoading ? (
                <ActivityIndicator className="py-8" />
              ) : members.map((member) => (
                (() => {
                  const choice = getChoice(member.id);
                  const guestCount = getGuestCount(member.id);
                  const memberTotal =
                    Number(choice.breakfast) +
                    Number(choice.lunch) +
                    Number(choice.dinner) +
                    guestCount;

                  return (
                <View key={member.id} className="flex-row items-center border-b border-100 py-4" style={{ minHeight: 68 }}>
                  <Text className={`flex-1 pl-4 text-200 `} > {member.name}</Text>
                  <View className="w-12 items-center">
                    <Checkbox value={choice.breakfast} disabled={busyKeys.includes(`${member.id}:${dateKey}`)} onValueChange={() => void updateMeal(member.id, "breakfast")} color={isDark ? "#FFFFFF" : "#000000"} style={{ borderRadius: 50, width: 18, height: 18, }}/>
                  </View>

                  <View className="w-12 items-center">
                    <Checkbox value={choice.lunch} disabled={busyKeys.includes(`${member.id}:${dateKey}`)} onValueChange={() => void updateMeal(member.id, "lunch")} color="black" style={{ borderRadius: 50, width: 18, height: 18,}} />
                  </View>

                  <View className="w-12 items-center">
                    <Checkbox value={choice.dinner} disabled={busyKeys.includes(`${member.id}:${dateKey}`)} onValueChange={() => void updateMeal(member.id, "dinner")} color="black" style={{ borderRadius: 50, width: 18, height: 18,}} />
                  </View>


                  <View className="w-16 items-center">
                    <Text className={`text-center font-semibold text-100-light `} > {memberTotal}</Text>

                    {/* Guest Number */}
                    {guestCount > 0 && (
                      <View className="mt-1 ">
                        <Text className="rounded-xl bg-200 p-1 text-[9px] font-medium text-100">Guest +{guestCount}</Text>
                      </View>
                    )}
                  </View> 
                </View>
                  );
                })()
              ))}

            </View>

            <View className="flex-row items-center justify-between border-t border-100 px-4 py-4">
              <Text className="font-semibold text-100-light">Total meals</Text>
              <Text className="font-semibold text-100-light">{dailyTotalMeals}</Text>
            </View>

          </View>
        </View>

      </View>

      <GuestModal isVisible={showGuest} onCancel={() => setShowGuest(false)} onAdd={handleAddGuest} members={members.map((m) => ({ id: m.id, name: m.name, }))} />

      </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default Meal 