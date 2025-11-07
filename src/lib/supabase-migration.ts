
import { supabase } from "./supabase";
import { storage } from "./storage";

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
    const localRequests = storage.getRequests();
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
