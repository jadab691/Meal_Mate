import React from "react";
import { Pressable, View } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Text from "@/components/Text";
import { useTheme } from "../../context/ThemeContext";

import MealIconActive from "../../assets/icons/meal.svg";
import MealIconInactive from "../../assets/icons/meal2.svg";
import StandingIconActive from "../../assets/icons/wallet.svg";
import StandingIconInactive from "../../assets/icons/wallet2.svg";
import ProfileIconActive from "../../assets/icons/nav-profile-active.svg";
import ProfileIconInactive from "../../assets/icons/nav-profile-inactive.svg";
import HomeIconActive from "../../assets/icons/nav-home-active.svg";
import HomeIconInactive from "../../assets/icons/home2.svg";

const navigationItems = {
  Home: {
    label: "Home",
    activeIcon: HomeIconActive,
    inactiveIcon: HomeIconInactive,
  },
  Meal: {
    label: "Meal",
    activeIcon: MealIconActive,
    inactiveIcon: MealIconInactive,
  },
  Standing: {
    label: "Standing",
    activeIcon: StandingIconActive,
    inactiveIcon: StandingIconInactive,
  },
  Profile: {
    label: "Profile",
    activeIcon: ProfileIconActive,
    inactiveIcon: ProfileIconInactive,
  },
} as const;

type BottomNavigationProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

function BottomNavigation({
  state,
  emitter,
  navigateToTab,
  descriptors,
}: BottomNavigationProps) {
  const insets = useSafeAreaInsets();
  const { isDark } = useTheme();

  return (
    <View
      className="px-5 pt-5"
      style={{
        paddingBottom: Math.max(insets.bottom, 20),
        backgroundColor: isDark ? "#000000" : "transparent",
      }}
    >
      <View className="h-[66px] flex-row items-center gap-px rounded-full bg-[#18181B] p-[5px]">
        {state.routes.map((route, index) => {
          const item =
            navigationItems[route.name as keyof typeof navigationItems];
          if (!item) return null;

          const focused = state.index === index;
          const Icon = focused ? item.activeIcon : item.inactiveIcon;
          const options = descriptors[route.key].options;

          return (
            <Pressable
              key={route.key}
              accessibilityLabel={
                options.tabBarAccessibilityLabel ?? item.label
              }
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              className={`h-full flex-row items-center justify-center rounded-full ${
                focused
                  ? "gap-2 px-5 py-4"
                  : "flex-1 bg-[#272727] p-[14px]"
              }`}
              style={
                focused
                  ? { width: 135, backgroundColor: "#FFFFFF" }
                  : undefined
              }
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: route.key,
                  canPreventDefault: true,
                });

                if (!focused && !event.defaultPrevented) {
                  navigateToTab(route.key);
                }
              }}
              onLongPress={() => {
                emitter.emit({
                  type: "tabLongPress",
                  target: route.key,
                });
              }}
            >
              <Icon width={24} height={24} />
              {focused && (
                <Text className="pt-[2px] text-base font-normal text-[#18181B]">
                  {item.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <BottomNavigation {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen name="Home" options={{ title: "Home" }} />
      <Tabs.Screen name="Meal" options={{ title: "Meal" }} />
      <Tabs.Screen name="Standing" options={{ title: "Standing" }} />
      <Tabs.Screen name="Profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
