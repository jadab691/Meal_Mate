import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '@/utils/supabase';
import type {
  DailyMeal,
  GuestMeal,
  MarketPurchase,
  Member,
  MemberPayment,
  Mess,
  MonthlyReportRow,
  NewDailyMeal,
  NewGuestMeal,
  NewMarketPurchase,
  NewMember,
  NewPayment,
  NewUtilityBill,
  Profile,
  UtilityBill,
  UtilityMemberDue,
  UtilityType,
} from './api.types';

interface ApiEnvelope<T> {
  data: T;
}

interface ApiFailure {
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function getApiBaseUrl() {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/+$/, '');

  if (Platform.OS === 'web') return 'http://localhost:4000';

  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:4000`;

  throw new Error(
    'Cannot determine the backend URL. Set EXPO_PUBLIC_API_URL and restart Expo.',
  );
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
  } = {},
): Promise<T> {
  const { data, error } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;

  if (error) throw new ApiError(error.message, 401, 'SESSION_ERROR');
  if (!accessToken) throw new ApiError('Please sign in again.', 401, 'UNAUTHENTICATED');

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new ApiError(
      'Could not reach the Meal Mate API. Check the backend server and API URL.',
      0,
      'NETWORK_ERROR',
    );
  }

  if (response.status === 204) return undefined as T;

  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | ApiFailure
    | null;

  if (!response.ok) {
    const failure = payload as ApiFailure | null;
    throw new ApiError(
      failure?.error?.message ?? `Request failed (${response.status}).`,
      response.status,
      failure?.error?.code,
    );
  }

  if (!payload || !('data' in payload)) {
    throw new ApiError('The API returned an invalid response.', response.status, 'INVALID_RESPONSE');
  }

  return payload.data;
}

async function collection<T>(path: string, messId: string) {
  const pageSize = 500;
  const rows: T[] = [];
  let offset = 0;

  while (true) {
    const query = new URLSearchParams({
      mess_id: messId,
      limit: String(pageSize),
      offset: String(offset),
    });
    const page = await request<T[]>(`${path}?${query.toString()}`);
    rows.push(...page);
    if (page.length < pageSize) return rows;
    offset += page.length;
  }
}

function create<T>(path: string, input: unknown) {
  return request<T>(path, { method: 'POST', body: input });
}

function update<T>(path: string, id: string, input: unknown) {
  return request<T>(`${path}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  });
}

function remove(path: string, id: string) {
  return request<void>(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export const api = {
  getProfile: () => request<Profile>('/profile'),
  updateProfile: (input: { full_name?: string; phone?: string | null }) =>
    request<Profile>('/profile', { method: 'PATCH', body: input }),
  getMesses: () => request<Mess[]>('/messes'),

  listMembers: (messId: string) => collection<Member>('/members', messId),
  createMember: (messId: string, input: NewMember) =>
    create<Member>('/members', { ...input, mess_id: messId }),
  updateMember: (id: string, input: Partial<NewMember>) =>
    update<Member>('/members', id, input),
  deleteMember: (id: string) => remove('/members', id),

  listDailyMeals: (messId: string) => collection<DailyMeal>('/daily-meals', messId),
  createDailyMeal: (input: NewDailyMeal) => create<DailyMeal>('/daily-meals', input),
  updateDailyMeal: (id: string, input: Partial<NewDailyMeal>) =>
    update<DailyMeal>('/daily-meals', id, input),

  listGuestMeals: (messId: string) => collection<GuestMeal>('/guest-meals', messId),
  createGuestMeal: (input: NewGuestMeal) => create<GuestMeal>('/guest-meals', input),
  deleteGuestMeal: (id: string) => remove('/guest-meals', id),

  listMarketPurchases: (messId: string) =>
    collection<MarketPurchase>('/market-purchases', messId),
  createMarketPurchase: (input: NewMarketPurchase) =>
    create<MarketPurchase>('/market-purchases', input),
  updateMarketPurchase: (id: string, input: Partial<NewMarketPurchase>) =>
    update<MarketPurchase>('/market-purchases', id, input),
  deleteMarketPurchase: (id: string) => remove('/market-purchases', id),

  listPayments: (messId: string) => collection<MemberPayment>('/payments', messId),
  createPayment: (input: NewPayment) => create<MemberPayment>('/payments', input),
  deletePayment: (id: string) => remove('/payments', id),

  listUtilityTypes: (messId: string) =>
    collection<UtilityType>('/utility-types', messId),
  createUtilityType: (messId: string, name: string) =>
    create<UtilityType>('/utility-types', { mess_id: messId, name }),
  deleteUtilityType: (id: string) => remove('/utility-types', id),

  listUtilityBills: (messId: string) =>
    collection<UtilityBill>('/utility-bills', messId),
  createUtilityBill: (input: NewUtilityBill) =>
    create<UtilityBill>('/utility-bills', input),
  updateUtilityBill: (id: string, input: { amount: number | null }) =>
    update<UtilityBill>('/utility-bills', id, input),
  deleteUtilityBill: (id: string) => remove('/utility-bills', id),
  allocateUtilityBill: (id: string, memberIds: string[]) =>
    request<{ allocated: boolean }>(`/utility-bills/${encodeURIComponent(id)}/allocate`, {
      method: 'POST',
      body: { member_ids: memberIds },
    }),
  listUtilityDues: (messId: string) =>
    collection<UtilityMemberDue>('/utility-dues', messId),

  getMonthlyReport: (messId: string, month: string) => {
    const query = new URLSearchParams({ mess_id: messId, month });
    return request<MonthlyReportRow[]>(`/reports/monthly?${query.toString()}`);
  },
};
