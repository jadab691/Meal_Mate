import { z } from "zod";

const uuid = z.uuid();
const date = z.iso.date();
const name = z.string().trim().min(1).max(120);
const optionalId = { id: uuid.optional() };

export const memberCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  name,
  phone: z.string().max(40).optional(),
  joined_on: date.optional(),
  left_on: date.nullable().optional(),
  is_active: z.boolean().optional(),
}).strict();

export const memberUpdateSchema = memberCreateSchema
  .omit({ id: true, mess_id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const dailyMealCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  member_id: uuid,
  meal_date: date,
  breakfast: z.boolean().optional(),
  lunch: z.boolean().optional(),
  dinner: z.boolean().optional(),
}).strict();

export const dailyMealUpdateSchema = dailyMealCreateSchema
  .omit({ id: true, mess_id: true, member_id: true, meal_date: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const guestMealCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  host_member_id: uuid,
  meal_date: date,
  meal_count: z.number().int().positive(),
}).strict();

export const guestMealUpdateSchema = guestMealCreateSchema
  .omit({ id: true, mess_id: true, host_member_id: true, meal_date: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const marketPurchaseCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  buyer_member_id: uuid,
  product: z.string().trim().min(1).max(200),
  amount: z.number().positive().finite(),
  purchased_on: date.optional(),
}).strict();

export const marketPurchaseUpdateSchema = marketPurchaseCreateSchema
  .omit({ id: true, mess_id: true, buyer_member_id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const paymentCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  member_id: uuid,
  amount: z.number().positive().finite(),
  paid_on: date.optional(),
  note: z.string().max(500).nullable().optional(),
}).strict();

export const paymentUpdateSchema = paymentCreateSchema
  .omit({ id: true, mess_id: true, member_id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const utilityTypeCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  name,
  is_active: z.boolean().optional(),
}).strict();

export const utilityTypeUpdateSchema = utilityTypeCreateSchema
  .omit({ id: true, mess_id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const utilityBillCreateSchema = z.object({
  ...optionalId,
  mess_id: uuid,
  utility_type_id: uuid,
  bill_month: date.refine((value) => value.endsWith("-01"), "Use the first day of the bill month."),
  amount: z.number().nonnegative().finite().nullable().optional(),
}).strict();

export const utilityBillUpdateSchema = utilityBillCreateSchema
  .omit({ id: true, mess_id: true, utility_type_id: true })
  .partial()
  .refine((value) => Object.keys(value).length > 0);

export const profileUpdateSchema = z.object({
  full_name: name.optional(),
  phone: z.string().max(40).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0);
