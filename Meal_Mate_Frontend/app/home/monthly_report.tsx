import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, View, Pressable, ScrollView } from "react-native";
import Text from "@/components/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";

import ExportModal from "../tabs/export";
import { MaterialIcon , SimpleLineIcon, ExportIcon } from '@/components/Icons';
import { api } from "@/services/api";
import type { MonthlyReportRow } from "@/services/api.types";
import { useMess } from "@/context/MessContext";

const MonthlyReport = () => {
  const [month, setMonth] = useState(new Date());
  const [showExport, setShowExport] = useState(false);
  const [rows, setRows] = useState<MonthlyReportRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { mess } = useMess();
  const monthStart = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!mess) {
        setRows([]);
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const report = await api.getMonthlyReport(mess.id, monthStart);
        if (active) setRows(report);
      } catch (error) {
        if (active) {
          Alert.alert("Report unavailable", error instanceof Error ? error.message : "Please try again.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [mess, monthStart]);

  const changeMonth = (value: number) => {
    setMonth((prev) => {
      const next = new Date(prev);
      next.setDate(1);
      next.setMonth(next.getMonth() + value);
      return next;
    });
  };

  const formattedMonth = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const summary = rows[0];
  const money = (value: number | string | undefined) =>
    `৳${Number(value ?? 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;

  return (
    <SafeAreaView className={`flex-1 bg-base`}>
          <ScrollView className={`flex-1 bg-base`} contentContainerStyle={{ paddingBottom: 100 }}>        
            <View className={` bg-base`}>


        <Pressable className={`mb-5  flex-row items-center border-b-2 px-5 py-10 bg-100 border-300-tiny`} onPress={() => router.back()} >
          <MaterialIcon name="keyboard-arrow-left" size={32} className="text-300" />
          <Text className={`ml-3 flex-1 text-center text-xl font-semibold text-100`}>  Monthly Report </Text>
          <View className="w-8" />
        </Pressable>

        {/* Month Selector */}
        <View className={`mx-5 my-5 flex-row items-center justify-between rounded-xl border-2  px-4 py-5 bg-100 border-100`} >
          <Pressable onPress={() => changeMonth(-1)}>
            <SimpleLineIcon name="arrow-left" size={18} className="text-300" />
          </Pressable>

          <Text className={`font-semibold text-200`}> {formattedMonth}</Text>

          <Pressable onPress={() => changeMonth(1)}>
            <SimpleLineIcon name="arrow-right" size={18} className="text-300" />
          </Pressable>
        </View>


        {/*Total Count Cards */}
        <View className="mx-5 flex-row py-1">
          <View className={`mr-1 flex-1 items-center rounded-xl border  p-3 shadow-md bg-100 border-100`}>
            <Text className={`text-center text-lg font-semibold text-100`}> {isLoading ? "…" : Number(summary?.mess_meal_count ?? 0).toLocaleString()} </Text>
            <Text className={`text-center text-sm text-200`}> Total Meals</Text>
          </View>

          <View className={`mx-1 flex-1 items-center rounded-xl border p-3 shadow-md bg-100 border-100`}>
            <Text className={`text-center text-lg font-semibold text-100`}> {isLoading ? "…" : money(summary?.mess_market_cost)} </Text>
            <Text className={`text-center text-sm text-200`}> Market Cost</Text>
          </View>

          <View className={`ml-1 flex-1 items-center rounded-xl border  p-3 shadow-md  bg-100 border-100`}>
            <Text className={`text-center text-lg font-semibold text-100`}> {isLoading ? "…" : money(summary?.market_cost_per_meal)} </Text>
            <Text className={`text-center text-sm text-200`}> Meal Rate </Text>
          </View>
        </View>

        {/* Members Table */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className={`mx-5 mb-5 mt-4 overflow-hidden rounded-xl border bg-100 border-100`}>
            
            <View className={`flex-row border-b-2 py-5 px-1  border-300-tiny`}>
              <Text className={`w-24 px-3 font-semibold text-200`}> Member </Text>
              <Text className={`w-20 text-center font-semibold text-200`}> Meals </Text>
              <Text className={`w-20 text-center font-semibold text-200`}> Cost </Text>
              <Text className={`w-20 text-center font-semibold text-200`}> Paid </Text>
              <Text className={`w-20 text-center font-semibold text-200`}> Due/Rec. </Text>
            </View>

            {/* Table List */}
            {isLoading ? (
              <View className="items-center p-6"><ActivityIndicator /></View>
            ) : rows.length === 0 ? (
              <View className="items-center p-6"><Text className="text-200">No members or report data for this month.</Text></View>
            ) : rows.map((member) => (
              <View key={member.member_id} className={`flex-row items-center border-b py-5 px-1 border-300-tiny`} >
                <Text className={`w-24 px-5 text-base text-200`}> {member.member_name} </Text>

                <Text className={`w-20 text-center text-base text-100`}> {Number(member.meal_count)} </Text>

                <Text className={`w-20 text-center text-base text-100`}> {money(member.member_meal_cost)} </Text>

                <Text className={`w-20 text-center text-base text-100`}> {money(member.member_payments)} </Text>

               
                <Text className={`w-20 text-center text-base font-semibold ${
                    Number(member.member_balance) <= 0
                      ? "text-success-600"
                      : "text-danger-600"
                  }`}
                >
                  {money(member.member_balance)}
                </Text>

              </View>
            ))}
          </View>
        </ScrollView>


          <Pressable className="flex-row items-center justify-center  m-6 rounded-xl border border-300 px-5 py-5" onPress={() => setShowExport(true)} >
            <ExportIcon width={18} height={18} className="text-100" />
            <Text className={`ml-2 text-xl text-100`}> Export </Text>
          </Pressable>

        <ExportModal isVisible={showExport} onCancel={() => setShowExport(false)} onExport={(format) => { console.log("Selected:", format); setShowExport(false); }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default MonthlyReport;
