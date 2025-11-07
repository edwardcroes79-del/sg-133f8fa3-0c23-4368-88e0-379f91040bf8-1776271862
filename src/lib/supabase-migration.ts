
import { supabase } from "./supabase";

export async function migrateLocalStorageToSupabase() {
  if (typeof window === "undefined") return;

  try {
    // Migrate requests
    const localRequests = localStorage.getItem("requests");
    if (localRequests) {
      const requests = JSON.parse(localRequests);
      for (const request of requests) {
        await supabase.from("requests").upsert({
          id: request.id,
          table_number: request.tableNumber,
          request_type: request.type,
          notes: request.notes,
          status: request.status,
          created_at: request.timestamp,
          accepted_by: request.acceptedBy,
          accepted_at: request.acceptedAt,
          resolved_at: request.resolvedAt
        });
      }
      console.log("Migrated requests to Supabase");
    }

    // Migrate settings
    const settingsKeys = [
      "system_settings",
      "request_types",
      "footer_settings"
    ];

    for (const key of settingsKeys) {
      const value = localStorage.getItem(key);
      if (value) {
        await supabase.from("settings").upsert({
          key,
          value: JSON.parse(value)
        }, {
          onConflict: "key"
        });
        console.log(`Migrated ${key} to Supabase`);
      }
    }

    // Migrate QR codes
    const localTables = localStorage.getItem("tables");
    if (localTables) {
      const tables = JSON.parse(localTables);
      for (const table of tables) {
        await supabase.from("table_qr").upsert({
          table_number: table.number,
          qr_code: table.qrCode,
          active: true
        });
      }
      console.log("Migrated QR codes to Supabase");
    }

    console.log("Migration completed successfully!");
    return true;
  } catch (error) {
    console.error("Migration error:", error);
    return false;
  }
}

export async function clearLocalStorage() {
  if (typeof window === "undefined") return;
  
  const keysToKeep = ["theme", "auth_token"];
  const allKeys = Object.keys(localStorage);
  
  allKeys.forEach(key => {
    if (!keysToKeep.includes(key)) {
      localStorage.removeItem(key);
    }
  });
  
  console.log("Cleared localStorage (kept theme and auth)");
}
