import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";


import PeopleIcon from "../../assets/icons/people.svg";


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
import type { DailyMeal, GuestMeal, MarketPurchase, Member, Profile } from "@/services/api.types";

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
            Alert.alert("Dashboard unavailable", error instanceof Error ? error.message : "Please try again.");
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
  const breakfastCount =
    todayMeals.filter((meal) => meal.breakfast).length;
  const lunchCount = todayMeals.filter((meal) => meal.lunch).length;
  const dinnerCount = todayMeals.filter((meal) => meal.dinner).length;
  const guestCount = todayGuests.reduce((sum, meal) => sum + Number(meal.meal_count), 0);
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
  const joinedThisMonth = members.filter((member) => member.joined_on.startsWith(monthKey)).length;
  const formattedDate = date.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const percentage = Math.min(100, Math.round((totalMeals / maxMeals) * 100));

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * percentage) / 100;

  return (
    <SafeAreaView className="flex-1 bg-base">
      <ScrollView
        className="flex-1 bg-base"
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View className="h-full bg-base">
          <View className="flex-row p-5 ">
            <View className="m-2 h-20 w-20 border-2 rounded-full bg-base" />
            <View>
              <Text className="text-3xl font-semibold pt-5  mx-2 text-100">
                Hello {greetingName}!
              </Text>
              <Text className="mx-2 py-3 text-base font-normal text-300">
                Today: {formattedDate}{" "}
              </Text>
            </View>
          </View>

          <View className="flex-row justify-between px-5 py-3">
            <View className="w-full rounded-xl p-5 flex-row justify-between items-center bg-warning-light-100 dark:bg-warning-dark-100">
              <View className="flex-col p-2">
                <Text className="font-semibold text-xl py-2 text-200">
                  {" "}
                  Today’s Total Meals{" "}
                </Text>

                <View className="flex-row items-center">
                  <Text className="text-3xl font-semibold  text-100">
                    {" "}
                    {isLoading ? "…" : totalMeals}{" "}
                  </Text>
                  <Text className="py-2 text-300"> Meals </Text>
                </View>

                <Text className="text-300"> All meals summary for today </Text>
              </View>

              {/* circle progress bar */}
              <View className="h-28 w-28 items-center justify-center">
                <Svg width={90} height={90}>
                  <Circle
                    cx="45"
                    cy="45"
                    r={36}
                    stroke={isDark ? "#27272A" : "#E4E4E7"}
                    strokeWidth="10"
                    fill="none"
                  />
                  <Circle
                    cx="45"
                    cy="45"
                    r={36}
                    stroke={isDark ? "#FFFFFF" : "#18181B"}
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    rotation="-90"
                    origin="45, 45"
                  />
                </Svg>

                <View className="absolute items-center">
                  <FoodIcon width={18} height={18} className="text-200" />
                  <Text className="text-xs font-semibold">
                    {" "}
                    {isLoading ? "…" : `${totalMeals}/${maxMeals}`}{" "}
                  </Text>
                </View>
              </View>
            </View>
            <View></View>
          </View>

          {/* Todays Meal */}
          <View className="flex-row justify-between mx-5  py-2">
            <Text className="font-normal  text-xl text-100">Today’s Meals</Text>

            <Pressable
              className="flex-row items-center mr-2"
              onPress={() => router.push("/home/all_meals")}
            >
              <Text className="font-normal text-sm text-100">View Details</Text>
              <MaterialIcon
                name="keyboard-arrow-right"
                size={18}
                className="text-300"
              />
            </Pressable>
          </View>

          {/* Todays Meal card */}
          <View className="flex-row justify-between mx-5 py-1">
            <View className="flex-1 flex-col rounded-xl items-center shadow-md p-4 mr-1 border-300-tiny bg-100">
              <View
                className={`h-[44] w-[44] rounded-xl items-center justify-center  bg-primary-trans-100`}
              >
                <BreakfastIcon2 width={24} height={24} className="text-200" />
              </View>

              <Text className="font-semibold  py-2 text-lg text-100">
                {" "}
                Breakfast{" "}
              </Text>
              <Text className="font-semibold text-center text-lg text-100 ">
                {isLoading ? "…" : breakfastCount}
              </Text>
              <Text className="font-normal text-center  text-sm text-300">
                {" "}
                Meals{" "}
              </Text>
            </View>

            <View className="flex-1 flex-col rounded-xl items-center shadow-md p-4 mx-1 border-300-tiny  bg-100">
              <View
                className={`h-[44] w-[44] rounded-xl items-center justify-center  primary-trans-100`}
              >
                <LunchIcon2 width={24} height={24} className="text-200" />
              </View>

              <Text className="font-semibold  py-2 text-lg text-100">
                {" "}
                Lunch{" "}
              </Text>
              <Text className="font-semibold text-center text-lg text-100 ">
                {isLoading ? "…" : lunchCount}
              </Text>
              <Text className="font-normal text-center  text-sm text-300">
                {" "}
                Meals{" "}
              </Text>
            </View>

            <View className="flex-1 flex-col rounded-xl items-center shadow-md p-4 ml-1 border-300-tiny  bg-100">
              <View
                className={`h-[44] w-[44] rounded-xl items-center justify-center  primary-trans-100`}
              >
                <Dinner2Icon width={24} height={24} className="text-200" />
              </View>

              <Text className="font-semibold  py-2 text-lg text-100">
                Dinner
              </Text>
              <Text className={`font-semibold text-center text-lg  text-100`}>
                {isLoading ? "…" : dinnerCount}
              </Text>
              <Text className={`font-normal text-center  text-sm text-300`}>
                {" "}
                Meals{" "}
              </Text>
            </View>
          </View>

          {/* Daily Cost */}
          <View className="flex-row items-center mx-5 px-3 py-4 mt-5  rounded-xl border  shadow-lg bg-100  border-300-tiny ">
            <View className="flex-row items-center">
              <View
                className={`h-[44] w-[44] rounded-xl items-center justify-center mr-3  primary-trans-100`}
              >
                <ShoppingcartIcon width={24} height={24} className="text-200" />
              </View>

              <View>
                <Text className="font-semibold  text-2xl text-100 ">
                  {" "}
                  ৳{isLoading ? "…" : todayMarketCost.toLocaleString("en-BD")}{" "}
                </Text>
                <Text className="font-normal text-lg text-200 ">
                  {" "}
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
                size={32}
                className="text-300"
              />
            </Pressable>
          </View>

          {/* Monthly Cost */}
          <View className="flex-row items-center mx-5  px-3 py-4 mt-3 rounded-xl border  shadow-lg bg-100  border-300-tiny ">
            <View className="flex-row items-center">
              <View
                className={`h-[44] w-[44]  rounded-xl items-center justify-center mr-3  primary-trans-100`}
              >
                <Wallet2Icon width={24} height={24} className="text-200" />
              </View>

              <View>
                <Text className="font-semibold text-2xl text-100 ">
                  {" "}
                  ৳{isLoading ? "…" : monthlyMarketCost.toLocaleString("en-BD")}{" "}
                </Text>
                <Text className="font-normal text-lg text-200 ">
                  {" "}
                  Current Month Cost{" "}
                </Text>
              </View>
            </View>

            <Pressable
              className="ml-auto"
              onPress={() => router.push("/home/MonthCost")}
            >
              <MaterialIcon
                name="keyboard-arrow-right"
                size={32}
                className="text-300"
              />
            </Pressable>
          </View>

          {/* Member overview card */}
          <View className="flex-col items-center mx-5   px-5 py-4 mt-3 rounded-xl border shadow-lg bg-100  border-300-tiny ">
            <View className="flex-row items-center justify-between w-full mb-3">
              <Text className="font-normal text-lg text-200 ">
                Members Overview
              </Text>
              <Pressable
                className="flex-row items-center mr-2"
                onPress={() => router.push("/home/Member")}
              >
                <Text className="font-normal text-sm text-300 ">
                  View Details
                </Text>
                <MaterialIcon
                  name="keyboard-arrow-right"
                  size={18}
                  className="text-300"
                />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between w-full mb-3 mt-5">
              <View className="flex-row items-center">
                <View className="h-[52] w-[52]  rounded-2xl items-center justify-center mr-3 bg-black">
                  <PeopleIcon width={24} height={24} className="text-inverted" />
                </View>

                <View>
                  <Text className="font-semibold text-2xl text-100 "> {isLoading ? "…" : members.length} </Text>
                  <Text className="font-normal text-base text-200 ">
                    Total Members
                  </Text>
                </View>
              </View>

              <View className="ml-auto ">
                <View className="h-[25] w-[32] rounded-lg items-center justify-center ml-10 bg-200">
                  <Text className="text-100">{isLoading ? "…" : `+${joinedThisMonth}`}</Text>
                </View>
                <Text className=" text-sm text-300 font-normal">
                  This Month
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View className="m-5 p-5 border rounded-xl bg-100 border-300-tiny">
          <Pressable onPress={() => router.push("/home/monthly_report")}>
            <Text className="text-100">Open monthly report</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Add Member Button */}
      {/* <Pressable className={`absolute bottom-12 right-8 h-16 w-16 items-center justify-center rounded-2xl ${ isDark ? "bg-white" : "bg-[#18181B]" }`} onPress={() => setShowMember(true)}>
          <Add1Icon width={40} height={40} className={isDark ? "#18181B" : "#FFFFFF"}/>
        </Pressable> */}

      {/* <AddMemberModal isVisible={showMember} onCancel={() => setShowMember(false)} onAdd={(name, phone, date) => { console.log("New Member:", { name, phone, date }); setShowMember(false); }}/> */}
    </SafeAreaView>
  );
};

export default Home;
