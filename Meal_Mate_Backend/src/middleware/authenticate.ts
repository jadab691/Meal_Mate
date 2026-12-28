import type { RequestHandler } from "express";
import { AppError } from "../utils/app-error.js";
import { createSupabaseClient } from "../config/supabase.js";

export const authenticate: RequestHandler = async (request, _response, next) => {
  try {
    const authorization = request.header("authorization");
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      throw new AppError("Authentication is required.", 401, "UNAUTHENTICATED");
    }

    const client = createSupabaseClient(token);
    const { data, error } = await client.auth.getUser(token);

    if (error || !data.user) {
      throw new AppError("The access token is invalid or expired.", 401, "INVALID_TOKEN");
    }

    request.supabase = client;
    request.user = data.user;
    next();
  } catch (error) {
    next(error);
  }
};
