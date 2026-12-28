export interface Mess {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface Member {
  id: string;
  mess_id: string;
  name: string;
  phone: string;
  joined_on: string;
  left_on: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface DailyMeal {
  id: string;
  mess_id: string;
  member_id: string;
  meal_date: string;
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  updated_at: string;
  deleted_at: string | null;
}

export interface GuestMeal {
  id: string;
  mess_id: string;
  host_member_id: string;
  meal_date: string;
  meal_count: number;
  updated_at: string;
  deleted_at: string | null;
}

export interface MarketPurchase {
  id: string;
  mess_id: string;
  buyer_member_id: string;
  product: string;
  amount: number | string;
  purchased_on: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface MemberPayment {
  id: string;
  mess_id: string;
  member_id: string;
  amount: number | string;
  paid_on: string;
  note: string | null;
  updated_at: string;
  deleted_at: string | null;
}

export interface UtilityType {
  id: string;
  mess_id: string;
  name: string;
  is_active: boolean;
  updated_at: string;
  deleted_at: string | null;
}

export interface UtilityBill {
  id: string;
  mess_id: string;
  utility_type_id: string;
  bill_month: string;
  amount: number | string | null;
  is_allocated: boolean;
  updated_at: string;
  deleted_at: string | null;
}

export interface UtilityMemberDue {
  id: string;
  mess_id: string;
  utility_bill_id: string;
  member_id: string;
  amount_due: number | string;
  created_at: string;
}

export interface MonthlyReportRow {
  period_start: string;
  member_id: string;
  member_name: string;
  meal_count: number | string;
  market_cost_per_meal: number | string;
  member_meal_cost: number | string;
  member_utility_share: number | string;
  member_payments: number | string;
  member_balance: number | string;
  mess_meal_count: number | string;
  mess_market_cost: number | string;
  mess_utility_cost: number | string;
  unallocated_utility_cost: number | string;
}

export type NewMember = {
  name: string;
  phone?: string;
  joined_on?: string;
  left_on?: string | null;
  is_active?: boolean;
};

export type NewDailyMeal = {
  mess_id: string;
  member_id: string;
  meal_date: string;
  breakfast?: boolean;
  lunch?: boolean;
  dinner?: boolean;
};

export type NewGuestMeal = {
  mess_id: string;
  host_member_id: string;
  meal_date: string;
  meal_count: number;
};

export type NewMarketPurchase = {
  mess_id: string;
  buyer_member_id: string;
  product: string;
  amount: number;
  purchased_on?: string;
};

export type NewPayment = {
  mess_id: string;
  member_id: string;
  amount: number;
  paid_on?: string;
  note?: string | null;
};

export type NewUtilityBill = {
  mess_id: string;
  utility_type_id: string;
  bill_month: string;
  amount?: number | null;
};
