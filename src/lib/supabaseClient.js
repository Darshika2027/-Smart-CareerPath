import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const hasConfiguration =
  typeof supabaseUrl === "string" &&
  supabaseUrl.startsWith("https://") &&
  typeof supabaseAnonKey === "string" &&
  supabaseAnonKey.length > 20;

function configurationError() {
  return new Error(
    "Supabase configuration is missing. Add valid VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values to the project's .env file, then restart the Vite server."
  );
}

export const supabase = hasConfiguration
  ? createClient(supabaseUrl, supabaseAnonKey)
  : {
      auth: {
        getUser: async () => ({
          data: { user: null },
          error: configurationError(),
        }),
      },
      from: () => {
        throw configurationError();
      },
    };

export const isSupabaseConfigured = hasConfiguration;
