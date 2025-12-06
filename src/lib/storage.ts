export interface Request {
  id: string;
  tableNumber: string;
  type: string;
  note: string;
  status: "pending" | "accepted" | "resolved";
  timestamp: number;
}

export interface RequestType {
  id: string;
  label: string;
  icon: string;
  enabled: boolean;
  isDefault: boolean;
}

const STORAGE_KEY = "waiterRequests";

export const storage = {
  getRequests: (): Request[] => {
    if (typeof window === "undefined") return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveRequests: (requests: Request[]): void => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    } catch (error) {
      console.error("Failed to save requests:", error);
    }
  },

  addRequest: (request: Request): void => {
    const requests = storage.getRequests();
    requests.push(request);
    storage.saveRequests(requests);
  },

  updateRequest: (id: string, updates: Partial<Request>): void => {
    const requests = storage.getRequests();
    const updated = requests.map((req) =>
      req.id === id ? { ...req, ...updates } : req
    );
    storage.saveRequests(updated);
  },

  deleteRequest: (id: string): void => {
    const requests = storage.getRequests();
    const filtered = requests.filter((req) => req.id !== id);
    storage.saveRequests(filtered);
  },

  clearAll: (): void => {
    if (typeof window === "undefined") return;
    localStorage.setItem(STORAGE_KEY, "[]");
  },

  getEnabledRequestTypes: (): RequestType[] => {
    if (typeof window === "undefined") return [];
    try {
      const settingsData = localStorage.getItem("system_settings");
      if (!settingsData) {
        return [
          { id: "water", label: "Water", icon: "💧", enabled: true, isDefault: true },
          { id: "bill", label: "Bill", icon: "💳", enabled: true, isDefault: true },
          { id: "assistance", label: "Assistance", icon: "🔔", enabled: true, isDefault: true }
        ];
      }
      const settings = JSON.parse(settingsData);
      return settings.requestTypes?.filter((rt: RequestType) => rt.enabled) || [];
    } catch {
      return [
        { id: "water", label: "Water", icon: "💧", enabled: true, isDefault: true },
        { id: "bill", label: "Bill", icon: "💳", enabled: true, isDefault: true },
        { id: "assistance", label: "Assistance", icon: "🔔", enabled: true, isDefault: true }
      ];
    }
  }
};

export const getStoredRequests = storage.getRequests;
