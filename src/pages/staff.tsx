import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Check, X, Clock, Bell, BellOff, AlertCircle, CheckCircle, Volume2, Droplets, Receipt, HandHelping, Sparkles, ExternalLink } from "lucide-react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { storage, RequestType } from "@/lib/storage";
import { supabase, Request } from "@/lib/supabase";
import { isSupabaseConfigured } from "@/lib/supabase";
import { 
  playNotificationSound, 
  requestBrowserNotification, 
  showNotification,
  getNotificationPermission,
  isNotificationSupported,
  sendTestNotification,
  vibrateDevice,
  NotificationResult
} from "@/lib/notifications";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { isStaffAuthenticated, logoutStaff } from "@/lib/auth";

export default function StaffPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [requests, setRequests] = useState<Request[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "accepted" | "resolved">("all");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");
  const [showNotificationBanner, setShowNotificationBanner] = useState(false);
  const [pendingCountChanged, setPendingCountChanged] = useState(false);
  const [currentPendingCount, setCurrentPendingCount] = useState(0);
  
  // Enhanced diagnostic states
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "connected" | "failed" | "disconnected">("disconnected");
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [diagnosticLog, setDiagnosticLog] = useState<string[]>([]);
  const [pollingCount, setPollingCount] = useState(0);
  
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const previousPendingCount = useRef(0);
  const hasRequestedPermission = useRef(false);

  // CRITICAL: Add mounted state to prevent hydration mismatch
  const [mounted, setMounted] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  // CRITICAL: Set mounted state after client-side hydration
  useEffect(() => {
    setMounted(true);
    setLastUpdate(new Date());
    setIsIOS(typeof window !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent));
  }, []);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${message}`;
    console.log(logEntry);
    setDiagnosticLog(prev => [...prev.slice(-9), logEntry]); // Keep last 10 logs
  };

  useEffect(() => {
    if (!isStaffAuthenticated()) {
      router.push("/staff/login");
    }
  }, [router]);

  useEffect(() => {
    const loadRequestTypes = async () => {
      try {
        const { data, error } = await supabase
          .from("settings")
          .select("value")
          .eq("key", "request_types")
          .maybeSingle();

        if (error) {
          console.error("Error loading request types:", error);
          const defaultTypes = storage.getEnabledRequestTypes();
          setRequestTypes(defaultTypes);
          return;
        }

        if (data && data.value) {
          const types = Array.isArray(data.value) ? data.value : [];
          const enabledTypes = types.filter((t: RequestType) => t.enabled);
          setRequestTypes(enabledTypes);
        } else {
          const defaultTypes = storage.getEnabledRequestTypes();
          setRequestTypes(defaultTypes);
        }
      } catch (error) {
        console.error("Error loading request types:", error);
        const defaultTypes = storage.getEnabledRequestTypes();
        setRequestTypes(defaultTypes);
      }
    };

    loadRequestTypes();
  }, []);

  const handleLogout = () => {
    logoutStaff();
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out",
    });
    router.push("/staff/login");
  };

  useEffect(() => {
    // CRITICAL: Only run browser-only checks after mount
    if (!mounted) return;

    if (isNotificationSupported()) {
      const permission = getNotificationPermission();
      setNotificationPermission(permission);
      setShowNotificationBanner(permission !== "granted");
    } else {
      setShowNotificationBanner(true);
    }
  }, [mounted]);

  const handleRequestNotifications = async () => {
    if (hasRequestedPermission.current) return;
    hasRequestedPermission.current = true;

    const result: NotificationResult = await requestBrowserNotification();
    
    if (result.success) {
      setNotificationPermission("granted");
      setShowNotificationBanner(false);
      toast({
        title: "Notifications Enabled",
        description: result.message,
      });
    } else {
      toast({
        title: "Notifications Info",
        description: result.message,
        variant: "default",
      });
    }

    if (isNotificationSupported()) {
      setNotificationPermission(getNotificationPermission());
    }

    setTimeout(() => {
      hasRequestedPermission.current = false;
    }, 2000);
  };

  const handleTestNotification = () => {
    const result = sendTestNotification();
    toast({
      title: result.success ? "Test Sent" : "Test Alert",
      description: result.message,
    });
  };

  const loadRequests = async () => {
    if (!isSupabaseConfigured()) {
      const localRequests = storage.getRequests();
      const formattedRequests: Request[] = localRequests.map(req => ({
        id: req.id,
        table_number: parseInt(req.tableNumber, 10),
        request_type: req.type,
        notes: req.note,
        status: req.status,
        created_at: new Date(req.timestamp).toISOString(),
        updated_at: new Date(req.timestamp).toISOString(),
        accepted_at: null,
        resolved_at: null,
        accepted_by: null,
      }));
      
      const newPendingCount = formattedRequests.filter((r) => r.status === "pending").length;
      setCurrentPendingCount(newPendingCount);
      setRequests(formattedRequests);
      setLastUpdate(new Date());

      if (newPendingCount > previousPendingCount.current) {
        setPendingCountChanged(true);
        setTimeout(() => setPendingCountChanged(false), 2000);

        if (notificationsEnabled) {
          const newRequests = newPendingCount - previousPendingCount.current;
          showNotification(
            "New Service Request",
            `${newRequests} new request${newRequests > 1 ? "s" : ""} waiting`
          );
          playNotificationSound();
          vibrateDevice(400);
          toast({
            title: "New Request",
            description: `${newRequests} new service request${newRequests > 1 ? "s" : ""}`,
          });
        }
      }

      previousPendingCount.current = newPendingCount;
      return;
    }

    try {
      addLog("📊 Fetching requests from Supabase...");
      const { data, error } = await supabase!
        .from("requests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        addLog(`❌ Error fetching requests: ${error.message}`);
        throw error;
      }

      const formattedRequests = data || [];
      const newPendingCount = formattedRequests.filter((r) => r.status === "pending").length;

      addLog(`✓ Loaded ${formattedRequests.length} requests (${newPendingCount} pending)`);
      setCurrentPendingCount(newPendingCount);
      setRequests(formattedRequests);
      setLastUpdate(new Date());

      if (newPendingCount > previousPendingCount.current) {
        setPendingCountChanged(true);
        setTimeout(() => setPendingCountChanged(false), 2000);

        if (notificationsEnabled) {
          const newRequests = newPendingCount - previousPendingCount.current;
          addLog(`🔔 New requests detected: ${newRequests}`);
          showNotification(
            "New Service Request",
            `${newRequests} new request${newRequests > 1 ? "s" : ""} waiting`
          );
          playNotificationSound();
          vibrateDevice(400);
          toast({
            title: "New Request",
            description: `${newRequests} new service request${newRequests > 1 ? "s" : ""}`,
          });
        }
      }

      previousPendingCount.current = newPendingCount;
    } catch (error) {
      console.error("Error loading requests:", error);
      addLog(`❌ Failed to load requests: ${error}`);
    }
  };

  // Enhanced real-time subscription with diagnostics
  useEffect(() => {
    loadRequests();

    if (isSupabaseConfigured() && supabase) {
      addLog("🚀 Initializing real-time subscription...");
      setRealtimeStatus("connecting");

      // Fallback polling mechanism
      const pollInterval = setInterval(async () => {
        const pollNum = pollingCount + 1;
        setPollingCount(pollNum);
        addLog(`🔄 Poll #${pollNum}: Checking for updates...`);
        await loadRequests();
      }, 5000); // Poll every 5 seconds

      const channelName = "staff-requests-channel";
      addLog(`📡 Creating channel: ${channelName}`);

      const channel = supabase
        .channel(channelName, {
          config: {
            broadcast: { self: true },
            presence: { key: "staff-dashboard" },
          },
        })
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "requests",
          },
          (payload) => {
            addLog(`🔥 REAL-TIME EVENT: ${payload.eventType}`);
            addLog(`   Table: ${payload.table}, Event: ${payload.eventType}`);
            loadRequests();
          }
        )
        .subscribe((status, err) => {
          addLog(`📡 Subscription status: ${status}`);
          
          if (err) {
            addLog(`❌ Subscription error: ${JSON.stringify(err)}`);
            setRealtimeStatus("failed");
          }
          
          if (status === "SUBSCRIBED") {
            addLog("✅ ✅ ✅ REAL-TIME ACTIVE!");
            setRealtimeStatus("connected");
            toast({
              title: "Real-time Connected",
              description: "Staff dashboard is now live!",
            });
          } else if (status === "CHANNEL_ERROR") {
            addLog("❌ CHANNEL_ERROR - Check Replication!");
            setRealtimeStatus("failed");
          } else if (status === "TIMED_OUT") {
            addLog("⏱️ Connection timed out");
            setRealtimeStatus("failed");
          } else if (status === "CLOSED") {
            addLog("🔌 Channel closed");
            setRealtimeStatus("disconnected");
          }
        });

      return () => {
        addLog(`🧹 Cleanup: Removing channel ${channelName}`);
        clearInterval(pollInterval);
        if (channel) {
          supabase.removeChannel(channel);
        }
        setRealtimeStatus("disconnected");
        setPollingCount(0);
      };
    } else {
      addLog("📍 Using localStorage polling mode");
      const interval = setInterval(() => {
        const pollNum = pollingCount + 1;
        setPollingCount(pollNum);
        loadRequests();
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [notificationsEnabled]);

  const updateRequestStatus = async (id: string, status: "accepted" | "resolved") => {
    if (!isSupabaseConfigured()) {
      const updated = requests.map((req) => {
        if (req.id === id) {
          const updatedReq = { ...req, status };
          if (status === "accepted") {
            updatedReq.accepted_at = new Date().toISOString();
            updatedReq.accepted_by = "staff";
          } else if (status === "resolved") {
            updatedReq.resolved_at = new Date().toISOString();
          }
          storage.updateRequest(id, updatedReq);
          return updatedReq;
        }
        return req;
      });
      setRequests(updated);

      if (status === "accepted") {
        vibrateDevice(200);
      }

      toast({
        title: status === "accepted" ? "Request Accepted" : "Request Resolved",
        description: `The request has been ${status}`,
      });
      return;
    }

    try {
      const updateData: any = { status };
      
      if (status === "accepted") {
        updateData.accepted_at = new Date().toISOString();
        updateData.accepted_by = "staff";
      } else if (status === "resolved") {
        updateData.resolved_at = new Date().toISOString();
      }

      const { error } = await supabase!
        .from("requests")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;

      const updated = requests.map((req) =>
        req.id === id ? { ...req, ...updateData } : req
      );
      setRequests(updated);

      if (status === "accepted") {
        vibrateDevice(200);
      }

      toast({
        title: status === "accepted" ? "Request Accepted" : "Request Resolved",
        description: `The request has been ${status}`,
      });
    } catch (error) {
      console.error("Error updating request:", error);
      toast({
        title: "Error",
        description: "Failed to update request",
        variant: "destructive",
      });
    }
  };

  const deleteRequest = async (id: string) => {
    if (!isSupabaseConfigured()) {
      const updated = requests.filter((req) => req.id !== id);
      setRequests(updated);
      storage.deleteRequest(id);

      toast({
        title: "Request Deleted",
        description: "The request has been removed",
      });
      return;
    }

    try {
      const { error } = await supabase!
        .from("requests")
        .delete()
        .eq("id", id);

      if (error) throw error;

      const updated = requests.filter((req) => req.id !== id);
      setRequests(updated);

      toast({
        title: "Request Deleted",
        description: "The request has been removed",
      });
    } catch (error) {
      console.error("Error deleting request:", error);
      toast({
        title: "Error",
        description: "Failed to delete request",
        variant: "destructive",
      });
    }
  };

  const clearAll = async () => {
    if (!isSupabaseConfigured()) {
      setRequests([]);
      storage.clearAll();
      toast({
        title: "All Cleared",
        description: "All requests have been removed",
      });
      return;
    }

    try {
      const { error } = await supabase!
        .from("requests")
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (error) throw error;

      setRequests([]);
      toast({
        title: "All Cleared",
        description: "All requests have been removed",
      });
    } catch (error) {
      console.error("Error clearing requests:", error);
      toast({
        title: "Error",
        description: "Failed to clear requests",
        variant: "destructive",
      });
    }
  };

  const filteredRequests = requests.filter((req) => {
    if (filter === "all") return true;
    return req.status === filter;
  });

  const pendingCount = currentPendingCount;
  const acceptedCount = requests.filter((r) => r.status === "accepted").length;

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getRequestAge = (timestamp: string) => {
    const minutes = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000);
    return minutes;
  };

  const getTimeSinceUpdate = () => {
    // CRITICAL: Return empty string during SSR to prevent hydration mismatch
    if (!mounted || !lastUpdate) return "";
    
    const seconds = Math.floor((Date.now() - lastUpdate.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ago`;
  };

  const getRequestTypeInfo = (typeLabel: string) => {
    const requestType = requestTypes.find(rt => rt.label === typeLabel);

    if (requestType && !requestType.isDefault) {
      return {
        icon: requestType.icon,
        isEmoji: true
      };
    }

    const iconMap: Record<string, typeof Droplets> = {
      "Water": Droplets,
      "Bill": Receipt,
      "Assistance": HandHelping
    };

    return {
      icon: iconMap[typeLabel] || Sparkles,
      isEmoji: false
    };
  };

  // CRITICAL: Don't render time-dependent content until mounted
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <Header isStaffAuthenticated={true} onLogout={handleLogout} />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading dashboard...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 relative overflow-hidden">
      <Header isStaffAuthenticated={true} onLogout={handleLogout} />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-indigo-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
        <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "2s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => router.push("/")} className="hover:bg-white/50">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadRequests}
              title="Refresh requests"
              className="bg-white/80 backdrop-blur-sm hover:bg-white"
            >
              <Clock className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              className="bg-white/80 backdrop-blur-sm hover:bg-white"
            >
              {notificationsEnabled ? (
                <Bell className="w-4 h-4 mr-2" />
              ) : (
                <BellOff className="w-4 h-4 mr-2" />
              )}
              {notificationsEnabled ? "Alerts On" : "Alerts Off"}
            </Button>
            {requests.length > 0 && (
              <Button variant="outline" onClick={clearAll} size="sm" className="bg-white/80 backdrop-blur-sm hover:bg-white">
                Clear All
              </Button>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
                  Staff Dashboard
                </h1>
                <p className="text-lg text-gray-600">Manage incoming service requests in real-time</p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full border border-gray-200 text-sm shadow-sm">
                <div className={`w-2 h-2 rounded-full ${
                  realtimeStatus === "connected" ? "bg-green-500 animate-pulse" : 
                  realtimeStatus === "connecting" ? "bg-yellow-500 animate-pulse" : 
                  "bg-gray-400"
                }`} />
                <span className="text-gray-700 font-medium">
                  {realtimeStatus === "connected" ? "Live" : 
                   realtimeStatus === "connecting" ? "Connecting..." : 
                   "Polling"} • {getTimeSinceUpdate()}
                </span>
              </div>
            </div>
          </div>

          {/* Enhanced Diagnostic Panel */}
          {isSupabaseConfigured() && realtimeStatus !== "connected" && (
            <Alert className="mb-6 border-yellow-200 bg-yellow-50">
              <AlertCircle className="h-5 w-5 text-yellow-600" />
              <AlertDescription>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-yellow-800 font-medium">
                      Real-time: {realtimeStatus === "connecting" ? "Connecting..." : "Using Polling Mode"}
                    </span>
                    <span className="text-xs text-gray-600">
                      Polls: {pollingCount}
                    </span>
                  </div>
                  
                  {diagnosticLog.length > 0 && (
                    <details className="pt-2 border-t border-yellow-300">
                      <summary className="text-xs font-semibold text-gray-700 cursor-pointer hover:text-gray-900">
                        View Connection Log ({diagnosticLog.length} entries)
                      </summary>
                      <div className="mt-2 bg-gray-900 text-green-400 p-3 rounded-lg text-xs font-mono max-h-40 overflow-y-auto">
                        {diagnosticLog.map((log, idx) => (
                          <div key={idx} className="mb-1">{log}</div>
                        ))}
                      </div>
                    </details>
                  )}
                  
                  <div className="pt-2 border-t border-yellow-300">
                    <p className="text-sm text-yellow-800 mb-2">
                      <strong>Enable Instant Updates:</strong> Real-time replication may not be enabled.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-white hover:bg-yellow-50 border-yellow-400 text-yellow-800 hover:text-yellow-900"
                      onClick={() => window.open("https://supabase.com/dashboard/project/eqbfzmsjjmuyydsdeehx/database/replication", "_blank")}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Check Replication Settings
                    </Button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {showNotificationBanner && (
            <Alert className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-lg">
              {notificationPermission === "granted" ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-blue-600" />
              )}
              <AlertTitle className="text-base font-semibold">
                {isIOS 
                  ? "Mobile Alerts Active" 
                  : notificationPermission === "denied" 
                    ? "Notifications Blocked"
                    : "Enable Notifications"}
              </AlertTitle>
              <AlertDescription className="space-y-3">
                {isIOS ? (
                  <>
                    <p className="text-sm text-gray-700">
                      iOS Safari doesn't support browser notifications, but you'll still receive:
                    </p>
                    <ul className="text-sm list-disc list-inside space-y-1 ml-2 text-gray-600">
                      <li>Sound alerts when new requests arrive</li>
                      <li>Vibration feedback (if enabled on your device)</li>
                      <li>Visual toast notifications on screen</li>
                    </ul>
                  </>
                ) : notificationPermission === "denied" ? (
                  <>
                    <p className="text-sm text-gray-700">
                      Notifications are blocked. To enable them:
                    </p>
                    <ol className="text-sm list-decimal list-inside space-y-1 ml-2 text-gray-600">
                      <li>Click the lock icon in your browser's address bar</li>
                      <li>Find "Notifications" and set to "Allow"</li>
                      <li>Refresh this page</li>
                    </ol>
                    <p className="text-sm text-gray-600 mt-2">
                      You'll still receive sound alerts and visual notifications on this page.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-gray-700">
                      Enable browser notifications to get alerts even when this tab is in the background.
                    </p>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" onClick={handleRequestNotifications} className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600">
                        Enable Notifications
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleTestNotification}>
                        <Volume2 className="w-4 h-4 mr-2" />
                        Test Alert
                      </Button>
                    </div>
                  </>
                )}
                {!isIOS && notificationPermission !== "denied" && (
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={() => setShowNotificationBanner(false)}
                    className="mt-2"
                  >
                    Dismiss
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <Card 
              className={`cursor-pointer card-hover border-2 overflow-hidden group bg-white/90 backdrop-blur-sm ${
                pendingCountChanged ? "ring-4 ring-orange-400 animate-pulse" : "border-orange-100"
              }`}
              onClick={() => setFilter("pending")}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400/10 to-red-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="pb-3 relative">
                <CardDescription className="text-base font-medium text-gray-600">Pending Requests</CardDescription>
                <CardTitle className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-orange-500 to-red-500 bg-clip-text text-transparent">
                  {pendingCount}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="cursor-pointer card-hover border-2 border-blue-100 overflow-hidden group bg-white/90 backdrop-blur-sm" onClick={() => setFilter("accepted")}>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 to-indigo-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="pb-3 relative">
                <CardDescription className="text-base font-medium text-gray-600">In Progress</CardDescription>
                <CardTitle className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-500 to-indigo-500 bg-clip-text text-transparent">
                  {acceptedCount}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="cursor-pointer card-hover border-2 border-purple-100 overflow-hidden group bg-white/90 backdrop-blur-sm" onClick={() => setFilter("all")}>
              <div className="absolute inset-0 bg-gradient-to-br from-purple-400/10 to-pink-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="pb-3 relative">
                <CardDescription className="text-base font-medium text-gray-600">Total Today</CardDescription>
                <CardTitle className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                  {requests.length}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
              size="sm"
              className={filter === "all" ? "bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600" : "bg-white/80 backdrop-blur-sm"}
            >
              All Requests
            </Button>
            <Button
              variant={filter === "pending" ? "default" : "outline"}
              onClick={() => setFilter("pending")}
              size="sm"
              className={filter === "pending" ? "bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600" : "bg-white/80 backdrop-blur-sm"}
            >
              Pending
            </Button>
            <Button
              variant={filter === "accepted" ? "default" : "outline"}
              onClick={() => setFilter("accepted")}
              size="sm"
              className={filter === "accepted" ? "bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600" : "bg-white/80 backdrop-blur-sm"}
            >
              In Progress
            </Button>
            <Button
              variant={filter === "resolved" ? "default" : "outline"}
              onClick={() => setFilter("resolved")}
              size="sm"
              className={filter === "resolved" ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600" : "bg-white/80 backdrop-blur-sm"}
            >
              Resolved
            </Button>
          </div>

          <div className="space-y-4">
            {filteredRequests.length === 0 ? (
              <Card className="border-2 border-gray-100 bg-white/90 backdrop-blur-sm">
                <CardContent className="py-16 text-center">
                  <Sparkles className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-xl font-medium text-gray-500">No requests to display</p>
                  <p className="text-sm text-gray-400 mt-2">New requests will appear here automatically</p>
                </CardContent>
              </Card>
            ) : (
              filteredRequests.map((request) => {
                const age = getRequestAge(request.created_at);
                const isUrgent = request.status === "pending" && age > 5;
                const typeInfo = getRequestTypeInfo(request.request_type);
                const RequestIcon = !typeInfo.isEmoji ? typeInfo.icon as React.ElementType : null;

                return (
                  <Card 
                    key={request.id} 
                    className={`card-hover border-2 overflow-hidden bg-white/95 backdrop-blur-sm ${
                      isUrgent ? "border-red-400 shadow-lg shadow-red-200 animate-pulse" : "border-gray-200"
                    }`}
                  >
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                        <div className="flex-1 w-full">
                          <div className="flex flex-wrap items-center gap-3 mb-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                request.status === "resolved" ? "bg-gradient-to-br from-green-400 to-emerald-500" :
                                request.status === "accepted" ? "bg-gradient-to-br from-blue-400 to-indigo-500" :
                                "bg-gradient-to-br from-orange-400 to-pink-500"
                              }`}>
                                {typeInfo.isEmoji ? (
                                  <span className="text-2xl">{typeInfo.icon as string}</span>
                                ) : RequestIcon && (
                                  <RequestIcon className="w-6 h-6 text-white" />
                                )}
                              </div>
                              <div className="text-2xl sm:text-3xl font-bold text-gray-900">
                                Table {request.table_number}
                              </div>
                            </div>
                            <Badge className={`capitalize text-sm px-3 py-1 ${
                              request.status === "resolved" ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0" :
                              request.status === "accepted" ? "bg-gradient-to-r from-blue-500 to-indigo-500 text-white border-0" :
                              "bg-gradient-to-r from-orange-500 to-pink-500 text-white border-0"
                            }`}>
                              {request.status}
                            </Badge>
                            <div className="flex items-center text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                              <Clock className="w-4 h-4 mr-1" />
                              {formatTime(request.created_at)}
                              {age > 0 && ` (${age}m ago)`}
                            </div>
                            {isUrgent && (
                              <Badge className="bg-gradient-to-r from-red-500 to-pink-500 text-white border-0 animate-pulse">
                                ⚠️ Urgent
                              </Badge>
                            )}
                          </div>
                          <div className="space-y-2">
                            <div className="text-lg sm:text-xl font-semibold capitalize text-gray-800">
                              {request.request_type}
                            </div>
                            {request.notes && (
                              <div className="text-sm sm:text-base text-gray-600 italic bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                                "{request.notes}"
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2 w-full sm:w-auto">
                          {request.status === "pending" && (
                            <Button
                              onClick={() => updateRequestStatus(request.id, "accepted")}
                              size="sm"
                              className="flex-1 sm:flex-none h-11 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 shadow-lg hover:shadow-xl transition-all"
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Accept
                            </Button>
                          )}
                          {request.status === "accepted" && (
                            <Button
                              onClick={() => updateRequestStatus(request.id, "resolved")}
                              size="sm"
                              className="flex-1 sm:flex-none h-11 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 shadow-lg hover:shadow-xl transition-all"
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Mark Resolved
                            </Button>
                          )}
                          {request.status === "resolved" && (
                            <Button
                              onClick={() => deleteRequest(request.id)}
                              size="sm"
                              variant="outline"
                              className="flex-1 sm:flex-none h-11 bg-white/80 backdrop-blur-sm hover:bg-red-50 hover:text-red-600 hover:border-red-300 transition-all"
                            >
                              <X className="w-4 h-4 mr-1" />
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
