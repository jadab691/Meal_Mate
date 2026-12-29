
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import Text from "@/components/Text";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { api } from '@/services/api';
import type {
  Member as ApiMember,
  MarketPurchase,
  MemberPayment,
  UtilityBill as ApiUtilityBill,
  UtilityMemberDue,
  UtilityType,
} from '@/services/api.types';
import { useMess } from '@/context/MessContext';
import { Checkbox } from 'expo-checkbox';

import AddMarketModal from '../../components/standing/AddMarketModal';
import AddPaymentModal from '../../components/standing/AddPaymentModal';

import { Ionicon, MaterialIcon , SimpleLineIcon , Add1Icon, Wallet2Icon , TrashIcon, WalletMinus, UserIcon } from '@/components/Icons';



// ---------------------------------------------------------------------------
// Types + dummy data (screenshot onujayi). Real data ashle ei state gulatei bosbe.
// ---------------------------------------------------------------------------

type StandingTab = 'market' | 'payment' | 'utilities';

interface Member {
  id: string;
  name: string;
  joined_on?: string;
  left_on?: string | null;
}

interface MarketItem {
  id: string;
  memberId: string;
  name: string;
  product: string;
  cost: number;
  dateKey: string; // YYYY-MM-DD
}

interface PaymentItem {
  id: string;
  date: string;
  dateKey: string;
  name: string;
  cost: number;
  product?: string;
}

interface UtilityBill {
  id: string;
  bill: string;
  cost: number | null;
  utilityTypeId: string;
  billId: string | null;
  isAllocated: boolean;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const isStandingTab = (value?: string): value is StandingTab =>
  value === 'market' || value === 'payment' || value === 'utilities';

const dateKeyOf = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

// "2026-05-01" -> "May 01, 2026"
const longLabelFromKey = (dateKey: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1).toLocaleDateString(
    'en-US',
    { month: 'long', day: '2-digit', year: 'numeric' },
  );
};

const longLabelOf = (date: Date) =>
  date.toLocaleDateString('en-US', {
    month: 'long',
    day: '2-digit',
    year: 'numeric',
  });

const getNumericAmount = (value: any): number => {
  if (value === null || value === undefined || value === '') return 0;

  const amount = String(value).replace(/[৳,\s]/g, '');

  if (/^\d{1,3}(?:\.\d{3})+$/.test(amount)) {
    return Number(amount.replace(/\./g, ''));
  }

  const number = Number(amount);
  return Number.isFinite(number) ? number : 0;
};

// ---------------------------------------------------------------------------
// Standing screen
// ---------------------------------------------------------------------------

const Standing = () => {
  const { tab } = useLocalSearchParams<{
    tab?: string;
  }>();
  const { isDark } = useTheme();
  const { mess } = useMess();

  // ----- Kon tab active (upper Market / Payment / Utilities button) -----
  const [activeTab, setActiveTab] = useState<StandingTab>(() =>
    isStandingTab(tab) ? tab : 'market',
  );

  // Deep-link param (?tab=utilities) change hole tab switch koro
  const [lastTabParam, setLastTabParam] = useState(tab);
  if (tab !== lastTabParam) {
    setLastTabParam(tab);
    if (isStandingTab(tab)) setActiveTab(tab);
  }

  const [memberList, setMemberList] = useState<Member[]>([]);
  const [allMarketPurchases, setAllMarketPurchases] = useState<MarketPurchase[]>([]);
  const [allPayments, setAllPayments] = useState<MemberPayment[]>([]);
  const [utilityTypes, setUtilityTypes] = useState<UtilityType[]>([]);
  const [allUtilityBills, setAllUtilityBills] = useState<ApiUtilityBill[]>([]);
  const [utilityDues, setUtilityDues] = useState<UtilityMemberDue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [allocationBill, setAllocationBill] = useState<UtilityBill | null>(null);
  const [selectedAllocationMembers, setSelectedAllocationMembers] = useState<string[]>([]);
  const [isAllocating, setIsAllocating] = useState(false);

  const loadStandingData = useCallback(async () => {
    if (!mess) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const [members, purchases, payments, types, bills, dues] = await Promise.all([
        api.listMembers(mess.id),
        api.listMarketPurchases(mess.id),
        api.listPayments(mess.id),
        api.listUtilityTypes(mess.id),
        api.listUtilityBills(mess.id),
        api.listUtilityDues(mess.id),
      ]);
      const activeMembers = members.filter((member) => member.is_active);
      setMemberList(activeMembers.map((member: ApiMember) => ({
        id: member.id,
        name: member.name,
        joined_on: member.joined_on,
        left_on: member.left_on,
      })));
      setAllMarketPurchases(purchases);
      setAllPayments(payments);
      setUtilityTypes(types.filter((item) => item.is_active));
      setAllUtilityBills(bills);
      setUtilityDues(dues);
    } catch (error) {
      Alert.alert("Standing data unavailable", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [mess]);

  useFocusEffect(
    useCallback(() => {
      void loadStandingData();
    }, [loadStandingData]),
  );

  // =========================================================================
  // MARKET state — Monthly + Daily duitar e ek-e state
  // =========================================================================

  const [viewMode, setViewMode] = useState<'monthly' | 'daily'>('monthly');
  const [showViewDropdown, setShowViewDropdown] = useState(false);
  const [marketMonth, setMarketMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [marketDate, setMarketDate] = useState(new Date());
  const [expandedDates, setExpandedDates] = useState<{
    [key: string]: boolean;
  }>(() => ({
    [longLabelOf(new Date())]: true,
  }));
  const [showMarket, setShowMarket] = useState(false);
  const marketItems = useMemo<MarketItem[]>(
    () =>
      allMarketPurchases.map((purchase) => ({
        id: purchase.id,
        memberId: purchase.buyer_member_id,
        name: memberList.find((member) => member.id === purchase.buyer_member_id)?.name ?? "Unknown",
        product: purchase.product,
        cost: Number(purchase.amount),
        dateKey: purchase.purchased_on,
      })),
    [allMarketPurchases, memberList],
  );

  const changeMarketMonth = (value: number) => {
    const next = new Date(marketMonth);
    next.setMonth(next.getMonth() + value);
    setMarketMonth(next);
  };

  const formattedMarketMonth = marketMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const changeMarketDate = (value: number) => {
    setMarketDate((previous) => {
      const next = new Date(previous);
      next.setDate(next.getDate() + value);
      return next;
    });
  };

  const formattedMarketDate = marketDate.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const getDatesInMonth = (currentDate: Date) => {
    const year = currentDate.getFullYear();
    const monthIndex = currentDate.getMonth();
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const dates = [];

    for (let i = 1; i <= lastDay; i++) {
      const d = new Date(year, monthIndex, i);
      dates.push(
        d.toLocaleDateString('en-US', {
          month: 'long',
          day: '2-digit',
          year: 'numeric',
        }),
      );
    }
    return dates;
  };

  const groupByDate = (items: MarketItem[]) => {
    const grouped: { [key: string]: MarketItem[] } = {};
    items.forEach((item) => {
      const label = longLabelFromKey(item.dateKey);
      if (!grouped[label]) grouped[label] = [];
      grouped[label].push(item);
    });
    return grouped;
  };

  const datesInMonth = getDatesInMonth(marketMonth);
  const groupedItems = groupByDate(marketItems);
  const todayMarketItems = marketItems.filter(
    (item) => item.dateKey === dateKeyOf(marketDate),
  );

  const toggleDate = (label: string) => {
    setExpandedDates((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  // AddMarketModal er onAdd — purono connection motoi, state ek tai bole
  // Monthly ar Daily duita tei add hobe.
  const handleAddMarket = async (
    memberId: string | null,
    product: string,
    amount: number,
    selectedDate: Date,
  ) => {
    if (!mess || memberId === null) return;

    const selectedMember = memberList.find(
      (member) => String(member.id) === memberId,
    );
    if (!selectedMember) return;

    try {
      const saved = await api.createMarketPurchase({
        mess_id: mess.id,
        buyer_member_id: memberId,
        product,
        amount,
        purchased_on: dateKeyOf(selectedDate),
      });
      setAllMarketPurchases((previous) => [...previous, saved]);
    } catch (error) {
      Alert.alert("Could not add market purchase", error instanceof Error ? error.message : "Please try again.");
      return;
    }

    // Notun item je date e add holo, duita view e sei date/mas e niye jaoa
    setMarketMonth(
      new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
    );
    setMarketDate(
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
      ),
    );
    setExpandedDates((prev) => ({ ...prev, [longLabelOf(selectedDate)]: true }));
    setShowMarket(false);
  };

  const viewDropdown = (
    <>
      <Pressable
        className="flex-row items-center rounded-xl border border-100 bg-100 px-3 py-3"
        onPress={() => setShowViewDropdown((prev) => !prev)}
      >
        <Text className={`text-sm text-200`}>
          {viewMode === 'monthly' ? 'Monthly' : 'Daily'}
        </Text>
        <SimpleLineIcon
          name="arrow-down"
          size={16}
          className="text-300"
          style={{ marginLeft: 8 }}
        />
      </Pressable>

      {showViewDropdown && (
        <View className="absolute right-0 top-[110%] z-10 w-36 overflow-hidden rounded-xl border border-100 bg-100">
          {(['monthly', 'daily'] as const).map((mode) => (
            <Pressable
              key={mode}
              className={`px-4 py-3 ${viewMode === mode ? 'bg-black' : ''}`}
              onPress={() => {
                setViewMode(mode);
                setShowViewDropdown(false);
              }}
            >
              <Text
                className={`text-sm ${
                  viewMode === mode ? 'text-inverted' : 'text-200'
                }`}
              >
                {mode === 'monthly' ? 'Monthly' : 'Daily'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </>
  );

  const monthlyView = (
    <>
      {/* Month + Monthly/Daily dropdown */}
      <View className="mx-5 mb-3 mt-4 flex-row items-center gap-3">
        <View className="flex-1">
          <View
            className="flex-row items-center justify-between rounded-xl border border-100 bg-100 px-3 py-3"
          >
            <Pressable onPress={() => changeMarketMonth(-1)}>
              <SimpleLineIcon name="arrow-left" size={18} className="text-300" />
            </Pressable>

            <Text className="text-sm font-normal text-200">
              {formattedMarketMonth}
            </Text>

            <Pressable onPress={() => changeMarketMonth(1)}>
              <SimpleLineIcon
                name="arrow-right"
                size={18}
                className="text-300"
              />
            </Pressable>
          </View>
        </View>

        <View className="w-[110px]">
          <View className="relative">{viewDropdown}</View>
        </View>
      </View>

      {/* Date onujayi expand/collapse list */}
      {datesInMonth.map((label) => {
        const dayData = groupedItems[label] || [];
        const isExpanded = !!expandedDates[label];
        const dayTotal = dayData.reduce(
          (sum, item) => sum + Number(item.cost || 0),
          0,
        );

        return (
          <View key={label} className="mx-5 mb-3">
            <View className="overflow-hidden rounded-xl bg-200 p-3">
              <Pressable
                onPress={() => toggleDate(label)}
                className="flex-row items-center justify-between px-1 py-2"
              >
                <Text className="text-xs font-semibold text-200">
                  {label}
                </Text>
                <Ionicon
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  className="text-300"
                />
              </Pressable>

              {isExpanded && (
                <View className="px-1 pb-1">
                  {dayData.length > 0 ? (
                    <>
                      {dayData.map((member, index) => (
                        <View
                          key={member.id || index}
                          className="mb-1 rounded-xl border border-100 bg-100"
                        >
                          <View className="px-3 pt-3">
                            <Text className="text-xs font-medium text-100">
                              {member.name || 'Unknown'}
                            </Text>
                          </View>

                          <View className="mx-3 mt-2 h-[1px] bg-200" />

                          <View className="flex-row items-center justify-between px-3 py-2">
                            <Text className="text-xs font-medium text-100">
                              {member.product || 'Unknown'}
                            </Text>

                            <Text className="text-xs font-semibold text-100">
                              ৳{Number(member.cost || 0).toLocaleString()}
                            </Text>
                          </View>
                        </View>
                      ))}

                      <View className="px-2 py-1">
                        <Text className="text-right text-xs font-bold text-100">
                          Cost - ৳{dayTotal.toLocaleString()}
                        </Text>
                      </View>
                    </>
                  ) : (
                    <View className="rounded-lg px-2">
                      <Text className={`text-sm text-300`}>
                        No market cost for this day
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </View>
        );
      })}
    </>
  );

  const dailyView = (
    <>
      {/* Date + Monthly/Daily dropdown */}
      <View className="mx-4 mb-5 flex-row items-center">
        <View className="mr-2 flex-1">
          <View
            className="flex-row items-center justify-between rounded-xl border border-100 bg-100 px-3 py-3"
          >
            <Pressable onPress={() => changeMarketDate(-1)}>
              <SimpleLineIcon name="arrow-left" size={18} className="text-300" />
            </Pressable>

            <Text className={`mx-2 flex-1 text-center text-sm text-200`}>
              {formattedMarketDate}
            </Text>

            <Pressable onPress={() => changeMarketDate(1)}>
              <SimpleLineIcon
                name="arrow-right"
                size={18}
                className="text-300"
              />
            </Pressable>
          </View>
        </View>

        <View className="relative">{viewDropdown}</View>
      </View>

      {/* Market list */}
      {todayMarketItems.length === 0 ? (
        <View className="mb-10 items-center justify-center px-5 py-10">
          <Text className="text-lg text-300">No market cost found</Text>
        </View>
      ) : (
        todayMarketItems.map((item) => (
          <View
            key={item.id}
            className="mx-5 my-1 rounded-xl border border-100 bg-100"
          >
            <View className="px-4 pt-3">
              <Text className="pl-1 text-xs font-medium text-100">
                {item.name}
              </Text>
            </View>

            <View className="mx-4 mt-2 h-[1px] bg-200" />

            <View className="flex-row items-center justify-between px-4 py-3">
              <Text className="text-sm font-semibold text-100">
                {item.product}
              </Text>

              <Text className="text-sm font-semibold text-100">
                ৳{item.cost.toLocaleString()}
              </Text>
            </View>
          </View>
        ))
      )}
    </>
  );

  const marketSection = (
    <>
      <ScrollView
        className={`flex-1 bg-base`}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {viewMode === 'monthly' ? monthlyView : dailyView}
      </ScrollView>

      <Pressable
        className={`absolute bottom-12 right-8 w-16 h-16 rounded-2xl items-center justify-center bg-black`}
        onPress={() => setShowMarket(true)}
      >
        <Add1Icon width={40} height={40} className="text-inverted" />
      </Pressable>

      <AddMarketModal
        isVisible={showMarket}
        onCancel={() => setShowMarket(false)}
        onAdd={handleAddMarket}
        members={memberList.map((member) => ({
          id: member.id,
          name: member.name,
        }))}
      />
    </>
  );

  // =========================================================================
  // PAYMENT state
  // =========================================================================

  const [payMonth, setPayMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [showPayment, setShowPayment] = useState(false);

  const changePayMonth = (value: number) => {
    setPayMonth((prev) => {
      const next = new Date(prev);
      next.setDate(1);
      next.setMonth(next.getMonth() + value);
      return next;
    });
  };

  const formattedPayMonth = payMonth
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    .replace(' ', ', ');

  const paymentList = useMemo<PaymentItem[]>(() => {
    const monthKey = `${payMonth.getFullYear()}-${String(payMonth.getMonth() + 1).padStart(2, '0')}`;
    return allPayments
      .filter((paymentItem) => paymentItem.paid_on.startsWith(monthKey))
      .map((paymentItem) => ({
        id: paymentItem.id,
        date: longLabelFromKey(paymentItem.paid_on),
        dateKey: paymentItem.paid_on,
        name: memberList.find((member) => member.id === paymentItem.member_id)?.name ?? 'Unknown',
        cost: Number(paymentItem.amount),
        product: paymentItem.note ?? undefined,
      }));
  }, [allPayments, memberList, payMonth]);

  // AddPaymentModal er onAdd — purono handler motoi
  const handleAddPayment = async (
    memberId: string,
    product: string,
    amount: number,
    date: Date,
  ) => {
    const selectedMember = memberList.find(
      (member) => String(member.id) === String(memberId),
    );
    if (!mess || !selectedMember) return;

    try {
      const saved = await api.createPayment({
        mess_id: mess.id,
        member_id: memberId,
        amount,
        paid_on: dateKeyOf(date),
        note: product.trim() || null,
      });
      setAllPayments((previous) => [...previous, saved]);
    } catch (error) {
      Alert.alert("Could not add payment", error instanceof Error ? error.message : "Please try again.");
      return;
    }
    setPayMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setShowPayment(false);
  };

  const paymentSection = (
    <>
      <ScrollView
        className={`flex-1 bg-base`}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Month */}
        <View className="mx-5 mb-3 mt-4">
          <View
            className="flex-row items-center justify-between rounded-xl border border-100 bg-100 px-3 py-3"
          >
            <Pressable onPress={() => changePayMonth(-1)}>
              <MaterialIcon
                name="keyboard-arrow-left"
                size={26}
                className="text-300"
              />
            </Pressable>

            <Text className={`font-semibold text-200`}>{formattedPayMonth}</Text>

            <Pressable onPress={() => changePayMonth(1)}>
              <MaterialIcon
                name="keyboard-arrow-right"
                size={26}
                className="text-300"
              />
            </Pressable>
          </View>
        </View>

        {/* Payment List */}
        {paymentList.length === 0 ? (
          <View className="mb-10 items-center justify-center px-5 py-10">
            <Text className="text-lg text-300">No payment found</Text>
          </View>
        ) : (
          paymentList.map((item, index) => (
            <View
              key={item.id ?? index}
              className="mx-5 my-1 flex-row items-center justify-between rounded-xl border border-100 bg-100 px-4 py-3"
            >
              <View>
                <Text className="text-[9px] font-normal text-200">
                  {item.date || 'Unknown'}
                </Text>
                <Text className="text-xs font-medium text-100-light">
                  {item.name || 'Unknown'}
                </Text>
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-semibold text-100">
                  ৳{Number(item.cost || 0).toLocaleString('en-BD')}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Pressable
        className={`absolute bottom-12 right-8 w-16 h-16 rounded-2xl items-center justify-center bg-black`}
        onPress={() => setShowPayment(true)}
      >
        <Add1Icon width={40} height={40} className="text-inverted" />
      </Pressable>

      <AddPaymentModal
        isVisible={showPayment}
        onCancel={() => setShowPayment(false)}
        onAdd={handleAddPayment}
        members={memberList.map((member) => ({
          id: String(member.id),
          name: member.name,
        }))}
      />
    </>
  );

  // =========================================================================
  // UTILITIES state — app/home/utilities_Bill.tsx)
  // =========================================================================

  const [utilMonth, setUtilMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [showForm, setShowForm] = useState(false);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [isSavingBill, setIsSavingBill] = useState(false);
  const [isResettingBills, setIsResettingBills] = useState(false);
  const billMonthKey = `${utilMonth.getFullYear()}-${String(utilMonth.getMonth() + 1).padStart(2, '0')}-01`;
  const billItems = useMemo<UtilityBill[]>(
    () =>
      utilityTypes.map((type) => {
        const existing = allUtilityBills.find(
          (bill) => bill.utility_type_id === type.id && bill.bill_month === billMonthKey,
        );
        return {
          id: existing?.id ?? type.id,
          bill: type.name,
          cost: existing?.amount === null || existing?.amount === undefined ? null : Number(existing.amount),
          utilityTypeId: type.id,
          billId: existing?.id ?? null,
          isAllocated: existing?.is_allocated ?? false,
        };
      }),
    [allUtilityBills, billMonthKey, utilityTypes],
  );

  const totalCost = billItems.reduce(
    (total, item) => total + getNumericAmount(item.cost),
    0,
  );

  const changeUtilMonth = (value: number) => {
    setUtilMonth((previous) => {
      const next = new Date(previous);
      next.setDate(1);
      next.setMonth(next.getMonth() + value);
      return next;
    });
  };

  const formattedUtilMonth = utilMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleDeleteBill = async (item: UtilityBill) => {
    try {
      await api.deleteUtilityType(item.utilityTypeId);
      if (item.billId) await api.deleteUtilityBill(item.billId);
      setUtilityTypes((previous) => previous.filter((type) => type.id !== item.utilityTypeId));
      setAllUtilityBills((previous) => previous.filter((bill) => bill.id !== item.billId));
    } catch (error) {
      Alert.alert("Could not delete utility", error instanceof Error ? error.message : "Please try again.");
    }
  };

  const handleAddBill = async () => {
    if (!mess || !billName.trim()) return;
    const parsedAmount = billAmount.trim()
      ? getNumericAmount(billAmount.trim())
      : null;
    if (parsedAmount !== null && parsedAmount < 0) {
      Alert.alert("Invalid amount", "Enter a positive amount or leave it blank.");
      return;
    }
    setIsSavingBill(true);
    try {
      const existingType = utilityTypes.find(
        (item) => item.name.toLocaleLowerCase() === billName.trim().toLocaleLowerCase(),
      );
      const type = existingType ?? await api.createUtilityType(mess.id, billName.trim());
      if (!existingType) {
        setUtilityTypes((previous) => [...previous, type]);
      }
      const existing = allUtilityBills.find(
        (bill) => bill.utility_type_id === type.id && bill.bill_month === billMonthKey,
      );
      const saved = existing
        ? await api.updateUtilityBill(existing.id, { amount: parsedAmount })
        : await api.createUtilityBill({
            mess_id: mess.id,
            utility_type_id: type.id,
            bill_month: billMonthKey,
            amount: parsedAmount,
          });
      setAllUtilityBills((previous) => [
        ...previous.filter((bill) => bill.id !== saved.id),
        saved,
      ]);
      setBillName('');
      setBillAmount('');
      setShowForm(false);
    } catch (error) {
      Alert.alert("Could not save utility bill", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setIsSavingBill(false);
    }
  };

  const handleResetAll = async () => {
    const existingBills = billItems.filter((item) => item.billId);
    if (!existingBills.length) return;
    setIsResettingBills(true);
    try {
      const billIds = existingBills.flatMap((item) => item.billId ? [item.billId] : []);
      const updated = await Promise.all(billIds.map((id) => api.updateUtilityBill(id, { amount: null })));
      setAllUtilityBills((previous) => [
        ...previous.filter((bill) => !updated.some((row) => row.id === bill.id)),
        ...updated,
      ]);
    } catch (error) {
      Alert.alert("Could not reset bills", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setIsResettingBills(false);
    }
  };

  const allocationEligibleMembers = useMemo(() => {
    if (!allocationBill) return [];
    const bill = allUtilityBills.find((row) => row.id === allocationBill.billId);
    if (!bill) return [];
    const monthStart = bill.bill_month;
    const monthEnd = dateKeyOf(new Date(
      Number(monthStart.slice(0, 4)),
      Number(monthStart.slice(5, 7)),
      0,
    ));
    return memberList.filter(
      (member) =>
        (!member.joined_on || member.joined_on <= monthEnd) &&
        (!member.left_on || member.left_on >= monthStart),
    );
  }, [allocationBill, allUtilityBills, memberList]);

  const handleAllocateBill = async () => {
    if (!allocationBill?.billId || !selectedAllocationMembers.length) {
      Alert.alert("Select members", "Choose at least one eligible member for the bill split.");
      return;
    }
    setIsAllocating(true);
    try {
      await api.allocateUtilityBill(allocationBill.billId, selectedAllocationMembers);
      await loadStandingData();
      setAllocationBill(null);
      setSelectedAllocationMembers([]);
    } catch (error) {
      Alert.alert("Could not allocate bill", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setIsAllocating(false);
    }
  };

  const currentBillIds = new Set(billItems.flatMap((item) => item.billId ? [item.billId] : []));
  const allocatedDues = utilityDues.filter((due) => currentBillIds.has(due.utility_bill_id));
  const allocatedTotal = allocatedDues
    .reduce((total, due) => total + Number(due.amount_due), 0);
  const unallocatedTotal = billItems
    .filter((item) => item.cost !== null && !item.isAllocated)
    .reduce((total, item) => total + Number(item.cost), 0);
  const perHeadShare = allocatedDues.length ? allocatedTotal / allocatedDues.length : 0;

  const utilitiesListView = (
    <ScrollView
      className="flex-1 bg-base"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 120 }}
    >
      {/* Month Selector */}
      <View className="mx-5 mb-3 mt-4">
        <View
          className="flex-row items-center justify-between rounded-xl border border-100 bg-100 px-3 py-3"
        >
          <Pressable onPress={() => changeUtilMonth(-1)}>
            <SimpleLineIcon name="arrow-left" size={18} className="text-300" />
          </Pressable>

          <Text className={`font-semibold text-200`}>{formattedUtilMonth}</Text>

          <Pressable onPress={() => changeUtilMonth(1)}>
            <SimpleLineIcon
              name="arrow-right"
              size={18}
              className="text-300"
            />
          </Pressable>
        </View>
      </View>

      {/* Total Utilities Bill  */}
      <View className="mx-4 flex-row justify-between py-1">
        <Pressable
          className={`w-full flex-row items-center justify-between rounded-xl p-3 ${
            isDark
              ? "border border-[#FA8D491A] bg-[#FA8D491A]"
              : "bg-[#FFF0E8]"
          }`}
          onPress={() => router.push({
            pathname: '/home/utilities_Bill',
            params: { month: billMonthKey },
          })}
        >
          <View className="flex-row items-center">
            <View
              className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-primary-trans-100"
            >
              <Wallet2Icon width={24} height={24} className="text-300" />
            </View>

            <View>
              <Text className="text-base font-semibold text-100">
                ৳{totalCost.toLocaleString('en-BD')}
              </Text>

              <Text className="text-xs text-300">Total Utilities Bill</Text>
            </View>
          </View>

          <MaterialIcon
            name="keyboard-arrow-right"
            size={22}
            className="text-300"
          />
        </Pressable>
      </View>

      {/* Per Head and Unpaid */}
      <View className="mx-4 flex-row justify-between gap-2 py-1">
        <View className="flex-1 flex-row items-center rounded-xl border border-300-tiny bg-100 p-3">
          <View
            className="h-9 w-9 items-center justify-center rounded-xl bg-primary-trans-100"
          >
            <UserIcon width={24} height={24} className="text-300" />
          </View>

          <View className="flex-col items-start pl-3">
            <Text className="text-base font-semibold text-100">৳{perHeadShare.toLocaleString('en-BD', { maximumFractionDigits: 2 })}</Text>
            <Text className="text-xs font-medium text-300">Avg. Share</Text>
          </View>
        </View>

        <View className="flex-1 flex-row items-center rounded-xl border border-300-tiny bg-100 p-3">
          <View
            className="h-9 w-9 items-center justify-center rounded-xl bg-primary-trans-100"
          >
            <WalletMinus width={24} height={24} className="text-300" />
          </View>

          <View className="flex-col items-start pl-3">
            <Text className="text-base font-semibold text-danger-600">
              ৳{unallocatedTotal.toLocaleString('en-BD', { maximumFractionDigits: 2 })}
            </Text>
            <Text className="text-xs font-medium text-300">Unpaid</Text>
          </View>
        </View>
      </View>

      {/* Bills List */}
      {isLoading ? (
        <ActivityIndicator className="py-8" />
      ) : billItems.length === 0 ? (
        <View className={`mx-5 items-center rounded-xl py-8 bg-100`}>
          <Text className="text-base text-300">No bills found</Text>
        </View>
      ) : (
        billItems.map((item, index) => {
          const hasAmount =
            item.cost !== null &&
            item.cost !== undefined &&
            String(item.cost).trim() !== '';

          return (
            <View key={item.id ?? index} className="mx-4 my-1 flex-row items-center">
              <View
                className="min-h-[64px] flex-1 flex-row items-center justify-between rounded-xl border border-100 bg-100 px-4 py-4"
              >
                <Text className={`mr-3 flex-1 text-sm font-normal text-300`}>
                  {item.bill || 'Not Set'}
                </Text>

                {hasAmount ? (
                  <Text
                    className={`text-right text-base font-medium ${
                      isDark ? 'text-[#E4E4E7]' : 'text-[#3F3F46]'
                    }`}
                  >
                    ৳{getNumericAmount(item.cost).toLocaleString('en-BD')}
                  </Text>
                ) : (
                  <View className="rounded-md bg-200 px-2 py-1">
                    <Text className="text-xs font-medium text-300">
                      Not Set
                    </Text>
                  </View>
                )}
                {item.isAllocated && (
                  <Text className="ml-2 text-xs text-success-600">Split</Text>
                )}
              </View>

              <Pressable
                className="ml-3 items-center justify-center"
                onPress={() => void handleDeleteBill(item)}
                hitSlop={10}
              >
                <TrashIcon width={24} height={24} className="text-300" />
              </Pressable>
              {item.billId && item.cost !== null && (
                <Pressable
                  className="ml-2 rounded-lg bg-200 px-3 py-3"
                  onPress={() => {
                    setAllocationBill(item);
                    setSelectedAllocationMembers([]);
                  }}
                >
                  <Text className="text-xs text-100">Split</Text>
                </Pressable>
              )}
            </View>
          );
        })
      )}

      {/* Bill Input (Add New form) */}
      {showForm && (
        <View className="mx-5 mb-4 mt-4 flex-row items-center gap-2">
          <View className="flex-1 flex-row items-center rounded-xl border border-100 bg-100 px-3 py-2">
            <TextInput
              className={`my-2 mx-5 flex-1 rounded-xl border-2 px-5 py-2 text-sm placeholder:text-200 ${
                isDark
                  ? 'border-[#27272A] text-white'
                  : 'border-[#E4E4E7] text-[#18181B]'
              }`}
              placeholder="Add Bill"
              value={billName}
              onChangeText={setBillName}
            />

            <TextInput
              className={`w-20 my-2 mr-5 rounded-xl border-2 px-5 py-2 text-sm placeholder:text-200 ${
                isDark
                  ? 'border-[#27272A] text-white'
                  : 'border-[#E4E4E7] text-[#18181B]'
              }`}
              placeholder="৳0"
              keyboardType="decimal-pad"
              value={billAmount}
              onChangeText={setBillAmount}
            />
          </View>

          <Pressable
            className={`h-14 w-12 rounded-xl items-center justify-center ${
              isDark ? 'bg-[#FFFFFF]' : 'bg-black'
            }`}
            onPress={() => void handleAddBill()}
            disabled={isSavingBill}
          >
            <View
              className={`h-6 w-6 items-center justify-center rounded-full ${
                isDark ? 'bg-[#18181B]' : 'bg-white'
              }`}
            >
              <MaterialIcon
                name="check"
                size={14}
                className="text-300"
              />
            </View>
          </Pressable>
        </View>
      )}

      {/* Add New & Reset All Buttons */}
      <View className="mx-5 my-2 flex-row items-center">
        <Pressable
          className="flex-1 flex-row items-center justify-center rounded-xl border py-3 border-300"
          onPress={() => setShowForm((prev) => !prev)}
        >
          <Add1Icon
            width={24}
            height={24}
            className={isDark ? '#D4D4D8' : '#52525B'}
          />
          <Text className="ml-2 text-sm font-semibold text-100-light">
          Add New
          </Text>
        </Pressable>

        <Pressable
          className="ml-3 flex-1 items-center justify-center rounded-xl border border-100 bg-200 py-3"
          onPress={() => void handleResetAll()}
          disabled={isResettingBills}
        >
          <Text className="text-sm font-semibold text-100-light">
            Rest All
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );

  const utilitiesSection = utilitiesListView;

  // =========================================================================
  // Render — header + upper tabs + active section
  // =========================================================================

  const tabButton = (tabValue: StandingTab, label: string, marginClass: string) => {
    const isActive = activeTab === tabValue;

    return (
      <Pressable
        className={`${marginClass} flex-1 items-center rounded-lg p-3 ${
          isActive ? 'bg-black' : 'bg-200'
        }`}
        onPress={() => setActiveTab(tabValue)}
      >
        <Text
          className={`text-center text-sm ${isActive ? 'text-inverted' : 'text-200'}`}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView className={`flex-1 bg-100`}>
      <View className={`bg-base flex-1`}>
        <View className="mb-1">
          <View
            className="flex-row items-center border-b px-5 py-4 border-300-tiny bg-100"
          >
            <Text
              className={`ml-3 flex-1 text-center text-xl font-semibold text-100`}
            >
              Standing
            </Text>
            <View style={{ width: 32 }} />
          </View>
        </View>

        {/* Upper Button — state switch */}
        <View className="mx-5 my-3 flex-row">
          {tabButton('market', 'Market', 'mr-1')}
          {tabButton('payment', 'Payment', 'mx-1')}
          {tabButton('utilities', 'Utilities', 'ml-1')}
        </View>

        {isLoading ? (
          <ActivityIndicator className="py-10" />
        ) : (
          <>
            {activeTab === 'market' && marketSection}
            {activeTab === 'payment' && paymentSection}
            {activeTab === 'utilities' && utilitiesSection}
          </>
        )}

        <Modal
          animationType="slide"
          transparent
          visible={allocationBill !== null}
          onRequestClose={() => setAllocationBill(null)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="max-h-[80%] rounded-t-3xl bg-100 px-5 pb-8 pt-5">
              <Text className="mb-2 text-center text-xl font-semibold text-100">
                Split {allocationBill?.bill}
              </Text>
              <Text className="mb-4 text-center text-sm text-300">
                Choose which members share this bill equally.
              </Text>
              <ScrollView>
                {allocationEligibleMembers.map((member) => {
                  const checked = selectedAllocationMembers.includes(member.id);
                  return (
                    <Pressable
                      key={member.id}
                      className="flex-row items-center border-b border-300-tiny px-2 py-4"
                      onPress={() => setSelectedAllocationMembers((previous) =>
                        checked
                          ? previous.filter((id) => id !== member.id)
                          : [...previous, member.id],
                      )}
                    >
                      <Checkbox
                        value={checked}
                        onValueChange={() => setSelectedAllocationMembers((previous) =>
                          checked
                            ? previous.filter((id) => id !== member.id)
                            : [...previous, member.id],
                        )}
                      />
                      <Text className="ml-3 text-base text-100">{member.name}</Text>
                    </Pressable>
                  );
                })}
                {allocationEligibleMembers.length === 0 && (
                  <Text className="py-6 text-center text-300">No members were active during this bill month.</Text>
                )}
              </ScrollView>
              <Pressable
                className="mt-5 items-center rounded-xl bg-black py-4"
                onPress={() => void handleAllocateBill()}
                disabled={isAllocating}
              >
                {isAllocating ? (
                  <ActivityIndicator color={isDark ? "#18181B" : "#FFFFFF"} />
                ) : (
                  <Text className="font-semibold text-inverted">Save equal split</Text>
                )}
              </Pressable>
              <Pressable className="mt-3 items-center py-3" onPress={() => setAllocationBill(null)}>
                <Text className="text-100">Cancel</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
};

export default Standing;
