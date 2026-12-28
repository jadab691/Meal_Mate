import type { PostgrestError } from "@supabase/supabase-js";
import { AppError } from "./app-error.js";

const statusByCode: Record<string, number> = {
  "23503": 400,
  "23505": 409,
  "23514": 400,
  "42501": 403,
};

export function throwDatabaseError(error: PostgrestError): never {
  const statusCode = statusByCode[error.code] ?? 500;
  const message =
    statusCode === 500
      ? "The database request could not be completed."
      : "The request conflicts with the current data or access rules.";

  throw new AppError(message, statusCode, error.code);
}
