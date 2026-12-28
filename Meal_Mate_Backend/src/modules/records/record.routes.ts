import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { AppError } from "../../utils/app-error.js";
import { throwDatabaseError } from "../../utils/database-error.js";
import type { Database } from "../../types/database.types.js";
import {
  dailyMealCreateSchema,
  dailyMealUpdateSchema,
  guestMealCreateSchema,
  guestMealUpdateSchema,
  marketPurchaseCreateSchema,
  marketPurchaseUpdateSchema,
  memberCreateSchema,
  memberUpdateSchema,
  paymentCreateSchema,
  paymentUpdateSchema,
  profileUpdateSchema,
  utilityBillCreateSchema,
  utilityBillUpdateSchema,
  utilityTypeCreateSchema,
  utilityTypeUpdateSchema,
} from "./record.schemas.js";

type TableName = keyof Database["public"]["Tables"];

function createRecordRouter(
  tableName: TableName,
  createSchema: z.ZodType<Record<string, unknown>>,
  updateSchema: z.ZodType<Record<string, unknown>>,
) {
  const router = Router();
  const listQuerySchema = z.object({
    mess_id: z.uuid(),
    limit: z.coerce.number().int().min(1).max(500).default(100),
    offset: z.coerce.number().int().min(0).default(0),
  }).strict();

  router.get(
    "/",
    asyncHandler(async (request, response) => {
      const { mess_id, limit, offset } = listQuerySchema.parse(request.query);
      const { data, error } = await request.supabase
        .from(tableName)
        .select("*")
        .eq("mess_id", mess_id)
        .is("deleted_at", null)
        .order("updated_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throwDatabaseError(error);
      response.json({ data });
    }),
  );

  router.post(
    "/",
    asyncHandler(async (request, response) => {
      const input = createSchema.parse(request.body);
      const { data, error } = await request.supabase
        .from(tableName)
        .insert(input)
        .select("*")
        .single();

      if (error) throwDatabaseError(error);
      response.status(201).json({ data });
    }),
  );

  router.patch(
    "/:id",
    asyncHandler(async (request, response) => {
      const id = z.uuid().parse(request.params.id);
      const input = updateSchema.parse(request.body);
      const { data, error } = await request.supabase
        .from(tableName)
        .update(input)
        .eq("id", id)
        .is("deleted_at", null)
        .select("*")
        .maybeSingle();

      if (error) throwDatabaseError(error);
      if (!data) throw new AppError("Record not found.", 404, "NOT_FOUND");
      response.json({ data });
    }),
  );

  router.delete(
    "/:id",
    asyncHandler(async (request, response) => {
      const id = z.uuid().parse(request.params.id);
      const { data, error } = await request.supabase
        .from(tableName)
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id)
        .is("deleted_at", null)
        .select("id")
        .maybeSingle();

      if (error) throwDatabaseError(error);
      if (!data) throw new AppError("Record not found.", 404, "NOT_FOUND");
      response.status(204).end();
    }),
  );

  return router;
}

export const recordRouter = Router();

recordRouter.get(
  "/profile",
  asyncHandler(async (request, response) => {
    const { data, error } = await request.supabase
      .from("profiles")
      .select("*")
      .eq("id", request.user.id)
      .single();
    if (error) throwDatabaseError(error);
    response.json({ data });
  }),
);

recordRouter.patch(
  "/profile",
  asyncHandler(async (request, response) => {
    const input = profileUpdateSchema.parse(request.body);
    const { data, error } = await request.supabase
      .from("profiles")
      .update(input)
      .eq("id", request.user.id)
      .select("*")
      .single();
    if (error) throwDatabaseError(error);
    response.json({ data });
  }),
);

recordRouter.get(
  "/messes",
  asyncHandler(async (request, response) => {
    const { data, error } = await request.supabase
      .from("messes")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: true });
    if (error) throwDatabaseError(error);
    response.json({ data });
  }),
);

recordRouter.use("/members", createRecordRouter("members", memberCreateSchema, memberUpdateSchema));
recordRouter.use("/daily-meals", createRecordRouter("daily_meals", dailyMealCreateSchema, dailyMealUpdateSchema));
recordRouter.use("/guest-meals", createRecordRouter("guest_meals", guestMealCreateSchema, guestMealUpdateSchema));
recordRouter.use("/market-purchases", createRecordRouter("market_purchases", marketPurchaseCreateSchema, marketPurchaseUpdateSchema));
recordRouter.use("/payments", createRecordRouter("member_payments", paymentCreateSchema, paymentUpdateSchema));
recordRouter.use("/utility-types", createRecordRouter("utility_types", utilityTypeCreateSchema, utilityTypeUpdateSchema));
recordRouter.use("/utility-bills", createRecordRouter("monthly_utility_bills", utilityBillCreateSchema, utilityBillUpdateSchema));
