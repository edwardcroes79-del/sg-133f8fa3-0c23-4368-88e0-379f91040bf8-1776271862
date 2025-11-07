
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (supabaseInstance) {
    return supabaseInstance;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase environment variables not configured. Real-time features will be disabled.");
    return null;
  }

  try {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
    return supabaseInstance;
  } catch (error) {
    console.error("Failed to initialize Supabase client:", error);
    return null;
  }
}

export const supabase = typeof window !== "undefined" ? getSupabase() : null;

export function isSupabaseConfigured(): boolean {
  return supabase !== null;
}

export interface Request {
  id: string;
  table_number: number;
  request_type: string;
  notes?: string;
  status: "pending" | "accepted" | "resolved";
  created_at: string;
  updated_at: string;
  accepted_by?: string;
  accepted_at?: string;
  resolved_at?: string;
}

export interface Settings {
  id: string;
  key: string;
  value: any;
  updated_at: string;
}

export interface Staff {
  id: string;
  username: string;
  password_hash: string;
  role: "staff" | "admin";
  created_at: string;
}

export interface TableQR {
  id: string;
  table_number: number;
  qr_code: string;
  active: boolean;
  created_at: string;
}
