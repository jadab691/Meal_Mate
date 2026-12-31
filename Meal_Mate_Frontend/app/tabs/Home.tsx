import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Image, Pressable, ScrollView, View } from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

import PeopleIcon from "../../assets/icons/people.svg";
import MonthlyReportImage from "../../assets/images/monthly-report.svg";

// import AddMemberModal from "../AddMemberModal";eContext";
import {
  BreakfastIcon2,
  Dinner2Icon,
  LunchIcon2,
  MaterialIcon,
  ShoppingcartIcon,
  Wallet2Icon,
  FoodIcon,
} from "@/components/Icons";
import { useTheme } from "../../context/ThemeContext";
import { useMess } from "@/context/MessContext";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
import type {
  DailyMeal,
  GuestMeal,
  MarketPurchase,
  Member,
  Profile,
} from "@/services/api.types";

const Home = () => {
  const { isDark } = useTheme();
  const { mess } = useMess();
  const { user } = useAuth();
  const [date] = useState(new Date());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [dailyMeals, setDailyMeals] = useState<DailyMeal[]>([]);
  const [guestMeals, setGuestMeals] = useState<GuestMeal[]>([]);
  const [marketPurchases, setMarketPurchases] = useState<MarketPurchase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(false);
  const dateKey = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
  const monthKey = dateKey.slice(0, 7);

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
          const [profileData, memberRows, mealRows, guestRows, purchaseRows] =
            await Promise.all([
              api.getProfile(),
              api.listMembers(mess.id),
              api.listDailyMeals(mess.id),
              api.listGuestMeals(mess.id),
              api.listMarketPurchases(mess.id),
            ]);
          if (!active) return;
          setProfile(profileData);
          setMembers(memberRows.filter((member) => member.is_active));
          setDailyMeals(mealRows);
          setGuestMeals(guestRows);
          setMarketPurchases(purchaseRows);
        } catch (error) {
          if (active) {
            Alert.alert(
              "Dashboard unavailable",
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

  const todayMeals = dailyMeals.filter((meal) => meal.meal_date === dateKey);
  const todayGuests = guestMeals.filter((meal) => meal.meal_date === dateKey);
  const breakfastCount = todayMeals.filter((meal) => meal.breakfast).length;
  const lunchCount = todayMeals.filter((meal) => meal.lunch).length;
  const dinnerCount = todayMeals.filter((meal) => meal.dinner).length;
  const guestCount = todayGuests.reduce(
    (sum, meal) => sum + Number(meal.meal_count),
    0,
  );
  const totalMeals = breakfastCount + lunchCount + dinnerCount + guestCount;
  const maxMeals = Math.max(members.length * 3 + guestCount, 1);
  const metadataName = user?.user_metadata?.full_name;
  const greetingName =
    profile?.full_name.split(" ")[0] ??
    (typeof metadataName === "string" ? metadataName : "there");
  const todayMarketCost = marketPurchases
    .filter((purchase) => purchase.purchased_on === dateKey)
    .reduce((total, purchase) => total + Number(purchase.amount), 0);
  const monthlyMarketCost = marketPurchases
    .filter((purchase) => purchase.purchased_on.startsWith(monthKey))
    .reduce((total, purchase) => total + Number(purchase.amount), 0);
  const joinedThisMonth = members.filter((member) =>
    member.joined_on.startsWith(monthKey),
  ).length;
  const formattedDate = date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const percentage = Math.min(100, Math.round((totalMeals / maxMeals) * 100));

  const radius = 43.75;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View className="bg-base">
          <View className="h-[90px] flex-row items-center px-5">
            <View className="mr-4 h-[48px] w-[48px] overflow-hidden rounded-full border-2 border-300-tiny bg-[#FFFAE2]">
              <Image
                source={require("../../assets/images/design-avatar.png")}
                className="h-full w-full"
                resizeMode="cover"
              />
            </View>
            <View className="flex-1">
              <Text className="text-[20px] font-semibold leading-[34px] text-100">
                Hello {greetingName}!
              </Text>
              <Text className="text-[14px] font-normal leading-[22px] text-300">
                Today: {formattedDate}
              </Text>
            </View>
          </View>

          <View className="mx-4">
            <View
              className={`h-[140px] w-full flex-row items-center justify-between rounded-[16px] px-[25px] py-[25px] ${
                isDark //here change kora lagbo . manually bad dia auto kora lagbo .
                  ? "border border-[#FA8D491A] bg-[#FA8D491A]"
                  : "bg-[#FFF0E8]"
              }`}
            >
              <View className="flex-col">
                <Text className="text-[16px] font-semibold leading-[22px] text-200">
                  Today’s Total Meals
                </Text>

                <View className="flex-row items-center">
                  <Text className="text-[28px] font-semibold leading-[39px] text-100">
                    {isLoading ? "…" : totalMeals}
                  </Text>
                  <Text className="pl-2 text-[16px] leading-[22px] text-300">
                    Meals
                  </Text>
                </View>

                <Text className="text-[12px] leading-[17px] text-300">
                  All meals summary for today
                </Text>
              </View>

              {/* circle progress bar */}
              <View className="h-[100px] w-[100px] items-center justify-center">
                <Svg width={100} height={100}>
                  <Circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke={isDark ? "#27272A" : "#E4E4E7"} //here change kora lagbo . manually bad dia auto kora lagbo .
                    strokeWidth="12.5"
                    fill="none"
                  />
                  <Circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke={isDark ? "#FFFFFF" : "#18181B"} //here change kora lagbo . manually bad dia auto kora lagbo .
                    strokeWidth="12.5"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation="-90"
                    origin="50, 50"
                  />
                </Svg>

                <View className="absolute items-center">
                  <FoodIcon width={24} height={24} className="text-200" />
                  <Text className="mt-[2px] text-[13px] font-semibold">
                    {isLoading ? "…" : `${totalMeals}/${maxMeals}`}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Todays Meal */}
          <View className="mx-5 mb-[12px] mt-5 h-[24px] flex-row items-center justify-between">
            <Text className="text-[16px] font-bold leading-[24px] text-100">
              Today’s Meals
            </Text>

            <Pressable
              className="mr-1 flex-row items-center"
              onPress={() => router.push("/home/all_meals")}
            >
              <Text className="text-[13px] leading-[20px] text-100">
                View Details
              </Text>
              <MaterialIcon
                name="keyboard-arrow-right"
                size={16}
                className="text-300"
              />
            </Pressable>
          </View>

          {/* Todays Meal card */}
          <View className="mx-5 flex-row justify-between gap-2">
            <View className="h-[118px] flex-1 flex-col items-center rounded-[12px] border border-300-tiny pt-[17px]">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-trans-100">
                <BreakfastIcon2 width={24} height={24} className="text-200" />
              </View>

              <Text className="mt-[6px] text-[12px] font-semibold leading-[20px] text-100">
                Breakfast
              </Text>
              <Text className="mt-[4px] text-center text-[20px] font-semibold leading-[29px] text-100">
                {isLoading ? "…" : breakfastCount}
              </Text>
              <Text className="text-center text-[12px] font-normal text-300">
                Meals
              </Text>
            </View>

            <View className="h-[118px] flex-1 flex-col items-center rounded-[12px] border border-300-tiny pt-[17px]">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-trans-100">
                <LunchIcon2 width={24} height={24} className="text-200" />
              </View>

              <Text className="mt-[6px] text-[12px] font-semibold leading-[20px] text-100">
                Lunch
              </Text>
              <Text className="mt-[4px] text-center text-[20px] font-semibold leading-[29px] text-100">
                {isLoading ? "…" : lunchCount}
              </Text>
              <Text className="text-center text-[12px] font-normal text-300">
                Meals
              </Text>
            </View>

            <View className="h-[118px] flex-1 flex-col items-center rounded-[12px] border border-300-tiny pt-[17px]">
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-trans-100">
                <Dinner2Icon width={24} height={24} className="text-200" />
              </View>

              <Text className="mt-[6px] text-[12px] font-semibold leading-[20px] text-100">
                Dinner
              </Text>
              <Text className="mt-[4px] text-center text-[20px] font-semibold leading-[29px] text-100">
                {isLoading ? "…" : dinnerCount}
              </Text>
              <Text className="text-center text-[12px] font-normal text-300">
                Meals
              </Text>
            </View>
          </View>

          {/* Daily Cost */}
          <View className="mx-5 mt-5 h-[80px] flex-row items-center rounded-[16px] border border-300-tiny bg-100 px-[21px] py-[20px]">
            <View className="flex-row items-center">
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary-trans-100">
                <ShoppingcartIcon width={24} height={24} className="text-200" />
              </View>

              <View>
                <Text className="text-[18px] font-semibold leading-[29px] text-100">
                  ৳{isLoading ? "…" : todayMarketCost.toLocaleString("en-BD")}
                </Text>
                <Text className="text-[14px] font-normal leading-[20px] text-200">
                  Today’s Cost
                </Text>
              </View>
            </View>

            <Pressable
              className="ml-auto"
              onPress={() => router.push("/home/MarketCost")}
            >
              <MaterialIcon
                name="keyboard-arrow-right"
                size={24}
                className="text-300"
              />
            </Pressable>
          </View>

          {/* Monthly Cost */}
          <View className="mx-5 mt-2 h-[80px] flex-row items-center rounded-[16px] border border-300-tiny bg-100 px-[21px] py-[20px]">
            <View className="flex-row items-center">
              <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-primary-trans-100">
                <Wallet2Icon width={24} height={24} className="text-200" />
              </View>

              <View>
                <Text className="text-[18px] font-semibold leading-[29px] text-100">
                  ৳{isLoading ? "…" : monthlyMarketCost.toLocaleString("en-BD")}
                </Text>
                <Text className="text-[14px] font-normal leading-[20px] text-200">
                  Current Month Cost
                </Text>
              </View>
            </View>

            <Pressable
              className="ml-auto"
              onPress={() => router.push("/home/MonthCost")}
            >
              <MaterialIcon
                name="keyboard-arrow-right"
                size={24}
                className="text-300"
              />
            </Pressable>
          </View>

          {/* Member overview card */}
          <View className="mx-5 mt-5 h-[131px] flex-col rounded-[16px] border border-300-tiny bg-100 px-[21px] py-[21px]">
            <View className="mb-2 w-full flex-row items-center justify-between">
              <Text className="text-[16px] font-normal text-200">
                Members Overview
              </Text>
              <Pressable
                className="flex-row items-center"
                onPress={() => router.push("/home/Member")}
              >
                <Text className="text-[12px] leading-[15px] text-300">
                  View Details
                </Text>
                <MaterialIcon
                  name="keyboard-arrow-right"
                  size={12}
                  className="text-300"
                />
              </Pressable>
            </View>

            <View className="mt-[6px] w-full flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="mr-[16px] h-[52px] w-[52px] items-center justify-center rounded-xl bg-black">
                  <PeopleIcon
                    width={24}
                    height={24}
                    className="text-inverted"
                  />
                </View>

                <View>
                  <Text className="text-[18px] font-semibold leading-[29px] text-100">
                    {isLoading ? "…" : members.length}
                  </Text>
                  <Text className="text-[12px] font-normal leading-[20px] text-200">
                    Total Members
                  </Text>
                </View>
              </View>

              <View className="ml-auto ">
                <View className="ml-8 h-[25px] w-8 items-center justify-center rounded-md bg-200">
                  <Text className="text-[12px] font-semibold leading-[17px] text-100">
                    {isLoading ? "…" : `+${joinedThisMonth}`}
                  </Text>
                </View>
                <Text className="text-[10px] leading-[14px] text-300">
                  This Month
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Pressable
          className="mx-5 mt-5 h-[196px] overflow-hidden rounded-[16px] border border-300-tiny bg-100"
          onPress={() => router.push("/home/monthly_report")}
        >
          <View className="h-[143px] flex-row items-center px-[18px]">
            <View className="flex-1 pr-2">
              <Text className="mb-2 self-start rounded-md border border-300-tiny px-2 py-1 text-[10px] leading-[16px] tracking-[1.15px] text-300">
                {date.toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
              </Text>
              <Text className="text-[18px] font-semibold leading-[28px] tracking-[-0.45px] text-100">
                Monthly report
              </Text>
              <Text className="mt-1 text-[12px] leading-[18px] text-200">
                Get your complete monthly spending summary
              </Text>
            </View>
            <MonthlyReportImage width={156} height={115} />
          </View>
          <View className="h-[50px] flex-row items-center justify-between border-t border-300-tiny px-[18px]">
            <Text className="text-[14px] font-semibold leading-[18px] text-100">
              View report
            </Text>
            <MaterialIcon
              name="keyboard-arrow-right"
              size={24}
              className="text-200"
            />
          </View>
        </Pressable>
      </ScrollView>

      <View className="absolute bottom-12 right-8 items-end">
        {isQuickActionsOpen && (
          <View className="mb-3 items-end gap-2">
            <Pressable
              className="h-[46px] flex-row items-center rounded-full bg-[#272727] px-4"
              onPress={() => {
                setIsQuickActionsOpen(false);
                router.push("/tabs/Meal");
              }}
              accessibilityLabel="Add Meal"
            >
              <MaterialIcon name="add" size={20} color="#FFFFFF" />
              <Text className="ml-2 text-sm text-white">Add Meal</Text>
            </Pressable>
            <Pressable
              className="h-[46px] flex-row items-center rounded-full bg-[#272727] px-4"
              onPress={() => {
                setIsQuickActionsOpen(false);
                router.push("/tabs/Standing");
              }}
              accessibilityLabel="Add Market"
            >
              <MaterialIcon name="add" size={20} color="#FFFFFF" />
              <Text className="ml-2 text-sm text-white">Add Market</Text>
            </Pressable>
          </View>
        )}
        <Pressable
          className="h-16 w-16 items-center justify-center rounded-2xl bg-black"
          onPress={() => setIsQuickActionsOpen((open) => !open)}
          accessibilityLabel={
            isQuickActionsOpen ? "Close quick actions" : "Open quick actions"
          }
          accessibilityState={{ expanded: isQuickActionsOpen }}
        >
          <MaterialIcon
            name={isQuickActionsOpen ? "close" : "add"}
            size={40}
            color={isDark ? "#18181B" : "#FFFFFF"}
          />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default Home;
