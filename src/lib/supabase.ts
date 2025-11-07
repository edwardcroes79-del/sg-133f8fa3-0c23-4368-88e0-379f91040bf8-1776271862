
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables. Please add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to your .env.local file.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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
