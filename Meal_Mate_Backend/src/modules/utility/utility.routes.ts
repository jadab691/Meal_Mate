import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { AppError } from "../../utils/app-error.js";
import { throwDatabaseError } from "../../utils/database-error.js";

export const utilityRouter = Router();

utilityRouter.post(
  "/utility-bills/:id/allocate",
  asyncHandler(async (request, response) => {
    const billId = z.uuid().parse(request.params.id);
    const { member_ids } = z.object({
      member_ids: z.array(z.uuid()).min(1).max(500),
    }).strict().parse(request.body);

    const { error } = await request.supabase.rpc("allocate_utility_bill", {
      p_utility_bill_id: billId,
      p_member_ids: member_ids,
    });

    if (error) throwDatabaseError(error);
    response.json({ data: { allocated: true } });
  }),
);

utilityRouter.get(
  "/utility-dues",
  asyncHandler(async (request, response) => {
    const { mess_id, limit, offset } = z.object({
      mess_id: z.uuid(),
      limit: z.coerce.number().int().min(1).max(500).default(100),
      offset: z.coerce.number().int().min(0).default(0),
    }).strict().parse(request.query);

    const { data, error } = await request.supabase
      .from("utility_member_dues")
      .select("*")
      .eq("mess_id", mess_id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throwDatabaseError(error);
    response.json({ data });
  }),
);

utilityRouter.get(
  "/reports/monthly",
  asyncHandler(async (request, response) => {
    const { mess_id, month } = z.object({
      mess_id: z.uuid(),
      month: z.iso.date(),
    }).strict().parse(request.query);

    const { data, error } = await request.supabase.rpc("get_monthly_mess_report", {
      p_mess_id: mess_id,
      p_month: month,
    });

    if (error) throwDatabaseError(error);
    if (!data) throw new AppError("Report data was not returned.", 500, "REPORT_FAILED");
    response.json({ data });
  }),
);
