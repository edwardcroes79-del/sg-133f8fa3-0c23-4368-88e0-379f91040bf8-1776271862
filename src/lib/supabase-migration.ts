import { supabase } from "./supabase";
import { getStoredRequests } from "./storage";

// SQL to create all tables if they don't exist
const CREATE_TABLES_SQL = `
-- Create requests table
CREATE TABLE IF NOT EXISTS requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INTEGER NOT NULL,
  request_type TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'resolved')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_by TEXT,
  accepted_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Create settings table
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create staff table
CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('staff', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create tables (QR codes) table
CREATE TABLE IF NOT EXISTS table_qr (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INTEGER UNIQUE NOT NULL,
  qr_code TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_table_number ON requests(table_number);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_staff_username ON staff(username);
CREATE INDEX IF NOT EXISTS idx_table_qr_table_number ON table_qr(table_number);

-- Enable Row Level Security (RLS)
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_qr ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow all operations on requests" ON requests;
DROP POLICY IF EXISTS "Allow all operations on settings" ON settings;
DROP POLICY IF EXISTS "Allow all operations on staff" ON staff;
DROP POLICY IF EXISTS "Allow all operations on table_qr" ON table_qr;

-- Create policies (allow all operations - adjust for production security)
CREATE POLICY "Allow all operations on requests" ON requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on settings" ON settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on staff" ON staff FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on table_qr" ON table_qr FOR ALL USING (true) WITH CHECK (true);
`;

/**
 * Verify database schema exists by checking for required tables
 */
export async function verifyDatabaseSchema(): Promise<{ success: boolean; message: string }> {
  try {
    // Try to query the requests table to verify schema exists
    const { error } = await supabase
      .from("requests")
      .select("id")
      .limit(1);
    
    if (error) {
      // If error contains "relation does not exist", schema is not set up
      if (error.message.includes("relation") || error.message.includes("does not exist")) {
        return {
          success: false,
          message: "Database schema not found. Please run the SQL script manually in Supabase SQL Editor."
        };
      }
      return {
        success: false,
        message: `Database error: ${error.message}`
      };
    }

    return {
      success: true,
      message: "Database schema is properly configured!"
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Failed to verify schema: ${error.message}`
    };
  }
}

/**
 * Initialize default settings after schema is created
 */
export async function initializeDefaultSettings(): Promise<{ success: boolean; message: string }> {
  try {
    const defaultSettings = {
      request_types: ["Water", "Bill", "Menu", "Assistance"],
      business_info: {
        name: "Restaurant Name",
        address: "",
        phone: "",
        email: ""
      },
      footer_content: "Thank you for dining with us!"
    };

    // Insert default settings (only if they don't exist)
    for (const [key, value] of Object.entries(defaultSettings)) {
      const { error: settingsError } = await supabase
        .from("settings")
        .upsert({ key, value }, { onConflict: "key" });
      
      if (settingsError) {
        console.error(`Error inserting default setting ${key}:`, settingsError);
        return {
          success: false,
          message: `Failed to initialize setting: ${key}`
        };
      }
    }

    return {
      success: true,
      message: "Default settings initialized successfully!"
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Failed to initialize settings: ${error.message}`
    };
  }
}

/**
 * Migrates data from localStorage to Supabase.
 * This includes requests, system settings, and QR codes.
 * It checks for existing data to prevent duplicates.
 */
export async function migrateToSupabase() {
  if (typeof window === "undefined") {
    return { success: false, message: "Migration can only be performed on the client." };
  }

  try {
    const localRequests = getStoredRequests();
    let migratedCount = 0;

    // 1. Migrate Requests
    if (localRequests && localRequests.length > 0) {
      const existingIds = localRequests.map(r => r.id);
      const { data: existingSupabaseRequests, error: fetchError } = await supabase
        .from("requests")
        .select("id")
        .in("id", existingIds);

      if (fetchError) {
        throw new Error(`Error fetching existing requests: ${fetchError.message}`);
      }

      const existingSupabaseIds = new Set(existingSupabaseRequests.map(r => r.id));
      const requestsToMigrate = localRequests.filter(r => !existingSupabaseIds.has(r.id));

      if (requestsToMigrate.length > 0) {
        const supabaseRequests = requestsToMigrate.map(request => ({
          id: request.id,
          table_number: request.tableNumber,
          request_type: request.type,
          notes: request.note,
          status: request.status,
          created_at: new Date(request.timestamp).toISOString(),
        }));

        const { error: upsertError } = await supabase.from("requests").upsert(supabaseRequests);
        if (upsertError) {
          throw new Error(`Failed to upsert requests: ${upsertError.message}`);
        }
        migratedCount = requestsToMigrate.length;
      }
    }

    // 2. Migrate Settings
    const settingsKeys = ["system_settings", "footer_settings"];
    for (const key of settingsKeys) {
      const value = localStorage.getItem(key);
      if (value) {
        try {
          const parsedValue = JSON.parse(value);
          await supabase.from("settings").upsert({ key, value: parsedValue }, { onConflict: "key" });
        } catch (e) {
          console.warn(`Could not parse or migrate setting: ${key}`, e);
        }
      }
    }

    // 3. Migrate QR Codes
    const localTables = localStorage.getItem("tables");
    if (localTables) {
      try {
        const tables = JSON.parse(localTables);
        if (Array.isArray(tables) && tables.length > 0) {
          await supabase.from("table_qr").upsert(
            tables.map(table => ({
              table_number: table.number,
              qr_code: table.qrCode,
              active: true
            })),
            { onConflict: "table_number" }
          );
        }
      } catch (e) {
        console.warn("Could not parse or migrate QR code tables", e);
      }
    }
    
    if (migratedCount > 0) {
        return { success: true, message: `Successfully migrated ${migratedCount} new items.`, migratedCount };
    }
    return { success: true, message: "All data is already synchronized with Supabase.", migratedCount: 0 };

  } catch (error: any) {
    console.error("Migration to Supabase failed:", error);
    return { success: false, message: error.message || "An unknown error occurred during migration." };
  }
}
