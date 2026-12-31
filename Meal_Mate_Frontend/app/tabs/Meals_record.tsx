import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect } from "expo-router";
import ExportModal from "./export";
import {
  BreakfastIcon,
  DinnerIcon,
  ExportIcon,
  LunchIcon,
  MaterialIcon,
  SimpleLineIcon,
} from "@/components/Icons";
import { useMess } from "@/context/MessContext";
import { api } from "@/services/api";
import type { DailyMeal, GuestMeal, Member } from "@/services/api.types";

const MealsRecord = () => {
  const { mess } = useMess();
  const [month, setMonth] = useState(() => new Date());
  const [members, setMembers] = useState<Member[]>([]);
  const [dailyMeals, setDailyMeals] = useState<DailyMeal[]>([]);
  const [guestMeals, setGuestMeals] = useState<GuestMeal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showExport, setShowExport] = useState(false);
  const monthPrefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-`;

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        if (!mess) {
          setMembers([]);
          setDailyMeals([]);
          setGuestMeals([]);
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
            Alert.alert(
              "Meal record unavailable",
              error instanceof Error ? error.message : "Please try again.",
            );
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

  const changeMonth = (amount: number) => {
    setMonth((current) => {
      const next = new Date(current);
      next.setDate(1);
      next.setMonth(next.getMonth() + amount);
      return next;
    });
  };

  const formattedMonth = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const memberSummaries = members.map((member) => {
    const meals = dailyMeals.filter(
      (meal) =>
        meal.member_id === member.id && meal.meal_date.startsWith(monthPrefix),
    );
    const guests = guestMeals
      .filter(
        (meal) =>
          meal.host_member_id === member.id &&
          meal.meal_date.startsWith(monthPrefix),
      )
      .reduce((total, meal) => total + Number(meal.meal_count), 0);

    return {
      id: member.id,
      name: member.name,
      breakfast: meals.filter((meal) => meal.breakfast).length,
      lunch: meals.filter((meal) => meal.lunch).length,
      dinner: meals.filter((meal) => meal.dinner).length,
      guest: guests,
    };
  });

  return (
    <SafeAreaView className="flex-1 bg-100">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View className="h-full bg-base">
          <View className="mb-5">
            <Pressable
              className="flex-row items-center border-300-tiny bg-100 px-5 py-10"
              onPress={() => router.push("/tabs/Meal")}
            >
              <MaterialIcon
                name="keyboard-arrow-left"
                size={32}
                className="text-300"
              />
              <Text className="mr-9 flex-1 text-center text-xl font-semibold text-100">
                Meals Record
              </Text>
            </Pressable>
          </View>

          <View className="px-5 py-2">
            <View className="flex-row items-center justify-between rounded-xl border-2 border-100 bg-100 px-4 py-5">
              <Pressable
                onPress={() => changeMonth(-1)}
                accessibilityLabel="Previous month"
              >
                <SimpleLineIcon
                  name="arrow-left"
                  size={18}
                  className="text-300"
                />
              </Pressable>
              <Text className="font-semibold text-200">{formattedMonth}</Text>
              <Pressable
                onPress={() => changeMonth(1)}
                accessibilityLabel="Next month"
              >
                <SimpleLineIcon
                  name="arrow-right"
                  size={18}
                  className="text-300"
                />
              </Pressable>
            </View>
          </View>

          {isLoading ? (
            <ActivityIndicator className="py-10" />
          ) : memberSummaries.length === 0 ? (
            <Text className="px-5 py-8 text-center text-200">
              No members found.
            </Text>
          ) : (
            memberSummaries.map((member) => {
              const total =
                member.breakfast + member.lunch + member.dinner + member.guest;
              return (
                <View
                  key={member.id}
                  className="mx-5 my-1 rounded-lg border-2 border-100 bg-100"
                >
                  <View className="flex-row items-center justify-between px-4 py-5">
                    <Text className="text-100 font-bold text-100">
                      {member.name}
                    </Text>
                    <View>
                      <Text className="text-center text-xl font-semibold text-100">
                        {total}
                      </Text>
                      <Text className="font-semibold text- 100">Meals</Text>
                    </View>
                  </View>

                  <View className="mx-5 h-[1px] bg-[color:var(--border-300-tiny)]" />

                  <View className="flex-row items-center justify-between p-5">
                    <View className="flex-row items-center">
                      <BreakfastIcon
                        width={18}
                        height={18}
                        className="text-200"
                      />
                      <Text className="pl-2 text-100">
                        Breakfast: {member.breakfast}
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      ``
                      <LunchIcon width={18} height={18} className="text-300" />
                      <Text className="pl-2 text-100">
                        Lunch: {member.lunch}
                      </Text>
                    </View>
                    <View className="flex-row items-center">
                      <DinnerIcon width={18} height={18} className="text-200" />
                      <Text className="pl-2 text-100">
                        Dinner: {member.dinner}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}

          <Pressable
            className="m-5 flex-row items-center justify-center rounded-xl border border-default-400 px-5 py-5 dark:border-default-500"
            onPress={() => setShowExport(true)}
          >
            <ExportIcon width={18} height={18} className="text-100" />
            <Text className="ml-2 text-xl text-100">Export</Text>
          </Pressable>

          <ExportModal
            isVisible={showExport}
            onCancel={() => setShowExport(false)}
            onExport={(format) => {
              Alert.alert(
                "Export unavailable",
                `${format.toUpperCase()} export is not available yet.`,
              );
              setShowExport(false);
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default MealsRecord;
