type TableShape = {
  Row: Record<string, unknown>;
  Insert: Record<string, unknown>;
  Update: Record<string, unknown>;
  Relationships: [];
};

export type MonthlyReportRow = {
  period_start: string;
  member_id: string;
  member_name: string;
  meal_count: number;
  market_cost_per_meal: number;
  member_meal_cost: number;
  member_utility_share: number;
  member_payments: number;
  member_balance: number;
  mess_meal_count: number;
  mess_market_cost: number;
  mess_utility_cost: number;
  unallocated_utility_cost: number;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "12" };
  public: {
    Tables: {
      profiles: TableShape;
      messes: TableShape;
      members: TableShape;
      daily_meals: TableShape;
      guest_meals: TableShape;
      market_purchases: TableShape;
      member_payments: TableShape;
      utility_types: TableShape;
      monthly_utility_bills: TableShape;
      utility_member_dues: TableShape;
    };
    Views: Record<string, never>;
    Functions: {
      allocate_utility_bill: {
        Args: { p_utility_bill_id: string; p_member_ids: string[] };
        Returns: undefined;
      };
      get_monthly_mess_report: {
        Args: { p_mess_id: string; p_month: string };
        Returns: MonthlyReportRow[];
      };
      owns_mess: { Args: { p_mess_id: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
