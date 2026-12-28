import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "./database.types.js";

declare global {
  namespace Express {
    interface Request {
      supabase: SupabaseClient<Database>;
      user: User;
    }
  }
}

export {};
