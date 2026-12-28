import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middleware/async-handler.js";
import { createSupabaseClient } from "../../config/supabase.js";

const signupSchema = z.object({
  email: z.email(),
  password: z.string().min(10).max(72),
  full_name: z.string().trim().min(1).max(120),
  mess_name: z.string().trim().min(1).max(120).optional(),
}).strict();

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(72),
}).strict();

const refreshSchema = z.object({
  refresh_token: z.string().min(1),
}).strict();

export const authRouter = Router();

authRouter.post(
  "/signup",
  asyncHandler(async (request, response) => {
    const input = signupSchema.parse(request.body);
    const { data, error } = await createSupabaseClient().auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.full_name,
          ...(input.mess_name ? { mess_name: input.mess_name } : {}),
        },
      },
    });

    if (error) {
      response.status(400).json({
        error: { code: "SIGNUP_FAILED", message: error.message },
      });
      return;
    }

    response.status(201).json({ data });
  }),
);

authRouter.post(
  "/login",
  asyncHandler(async (request, response) => {
    const input = loginSchema.parse(request.body);
    const { data, error } = await createSupabaseClient().auth.signInWithPassword(input);

    if (error) {
      response.status(401).json({
        error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." },
      });
      return;
    }

    response.json({ data });
  }),
);

authRouter.post(
  "/refresh",
  asyncHandler(async (request, response) => {
    const input = refreshSchema.parse(request.body);
    const { data, error } = await createSupabaseClient().auth.refreshSession({
      refresh_token: input.refresh_token,
    });

    if (error) {
      response.status(401).json({
        error: { code: "INVALID_REFRESH_TOKEN", message: "The refresh token is invalid or expired." },
      });
      return;
    }

    response.json({ data });
  }),
);
