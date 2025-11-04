import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Check, X, Clock, Bell, BellOff, AlertCircle, CheckCircle, Volume2, Droplets, Receipt, HandHelping, Sparkles } from "lucide-react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { storage, Request, RequestType } from "@/lib/storage";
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
import { getPusherClient, PUSHER_CHANNEL, PUSHER_EVENTS } from "@/lib/pusher";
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
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const previousPendingCount = useRef(0);
  const hasRequestedPermission = useRef(false);

  useEffect(() => {
    if (!isStaffAuthenticated()) {
      router.push("/staff/login");
    }
  }, [router]);

  useEffect(() => {
    const loadedTypes = storage.getEnabledRequestTypes();
    setRequestTypes(loadedTypes);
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
    if (isNotificationSupported()) {
      const permission = getNotificationPermission();
      setNotificationPermission(permission);
      setShowNotificationBanner(permission !== "granted");
    } else {
      setShowNotificationBanner(true);
    }
  }, []);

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

  const forceRefresh = () => {
    const stored = storage.getRequests();
    const sorted = stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp);
    const newPendingCount = sorted.filter((r) => r.status === "pending").length;
    
    setCurrentPendingCount(newPendingCount);
    setRequests(sorted);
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
        toast({
          title: "New Request",
          description: `${newRequests} new service request${newRequests > 1 ? "s" : ""}`,
        });
      }
    }
    
    previousPendingCount.current = newPendingCount;
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        forceRefresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [notificationsEnabled]);

  useEffect(() => {
    const loadRequests = () => {
      const stored = storage.getRequests();
      const sorted = stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp);
      const newPendingCount = sorted.filter((r) => r.status === "pending").length;
      
      setCurrentPendingCount(newPendingCount);
      setRequests(sorted);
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
          toast({
            title: "New Request",
            description: `${newRequests} new service request${newRequests > 1 ? "s" : ""}`,
          });
        }
        
        previousPendingCount.current = newPendingCount;
      }
    };

    loadRequests();
    
    // Primary polling mechanism (always active as reliable fallback)
    const interval = setInterval(loadRequests, 500);
    
    // Attempt Pusher connection for enhanced real-time updates
    const pusher = getPusherClient();
    if (pusher) {
      try {
        const channel = pusher.subscribe(PUSHER_CHANNEL);
        
        pusher.connection.bind("connected", () => {
          setIsConnected(true);
          if (process.env.NODE_ENV === "development") {
            console.log("Pusher connected successfully");
          }
        });
        
        pusher.connection.bind("disconnected", () => {
          setIsConnected(false);
        });
        
        pusher.connection.bind("unavailable", () => {
          setIsConnected(false);
        });
        
        pusher.connection.bind("failed", () => {
          setIsConnected(false);
        });
        
        channel.bind(PUSHER_EVENTS.NEW_REQUEST, (data: Request) => {
          const stored = storage.getRequests();
          const sorted = stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp);
          const newPendingCount = sorted.filter((r) => r.status === "pending").length;
          
          setCurrentPendingCount(newPendingCount);
          setRequests(sorted);
          setLastUpdate(new Date());
          
          if (newPendingCount > previousPendingCount.current) {
            setPendingCountChanged(true);
            setTimeout(() => setPendingCountChanged(false), 2000);
            previousPendingCount.current = newPendingCount;
          }
          
          if (notificationsEnabled) {
            showNotification(
              "New Service Request",
              `Table ${data.tableNumber} - ${data.type}`
            );
            toast({
              title: "New Request",
              description: `Table ${data.tableNumber} needs ${data.type}`,
            });
          }
        });

        return () => {
          try {
            channel.unbind_all();
            channel.unsubscribe();
            pusher.connection.unbind_all();
          } catch (e) {
            // Silently handle cleanup errors
          }
          clearInterval(interval);
        };
      } catch (error) {
        // If Pusher setup fails, polling continues automatically
        console.warn("Pusher setup failed, using polling mode");
      }
    }

    // Cleanup function when Pusher is not available
    return () => clearInterval(interval);
  }, [notificationsEnabled, toast]);

  const updateRequestStatus = async (id: string, status: "accepted" | "resolved") => {
    storage.updateRequest(id, { status });
    const updated = requests.map((req) =>
      req.id === id ? { ...req, status } : req
    );
    setRequests(updated);
    
    try {
      const request = updated.find((req) => req.id === id);
      if (request) {
        await fetch("/api/pusher/trigger-request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: status === "accepted" ? PUSHER_EVENTS.REQUEST_UPDATED : PUSHER_EVENTS.REQUEST_RESOLVED,
            data: request,
          }),
        });
      }
    } catch (error) {
      console.error("Failed to send real-time status update:", error);
    }
    
    if (status === "accepted") {
      vibrateDevice(200);
    }
    
    toast({
      title: status === "accepted" ? "Request Accepted" : "Request Resolved",
      description: `The request has been ${status}`,
    });
  };

  const deleteRequest = (id: string) => {
    storage.deleteRequest(id);
    const updated = requests.filter((req) => req.id !== id);
    setRequests(updated);
  };

  const clearAll = () => {
    storage.clearAll();
    setRequests([]);
    toast({
      title: "All Cleared",
      description: "All requests have been removed",
    });
  };

  const filteredRequests = requests.filter((req) => {
    if (filter === "all") return true;
    return req.status === filter;
  });

  const pendingCount = currentPendingCount;
  const acceptedCount = requests.filter((r) => r.status === "accepted").length;

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getRequestAge = (timestamp: number) => {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);
    return minutes;
  };
  
  const getTimeSinceUpdate = () => {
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

  const isIOS = typeof window !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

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
              onClick={forceRefresh}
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
                <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500 animate-pulse" : "bg-yellow-500"}`} />
                <span className="text-gray-700 font-medium">
                  {isConnected ? "Live" : "Polling"} • {getTimeSinceUpdate()}
                </span>
              </div>
            </div>
          </div>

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
                const age = getRequestAge(request.timestamp);
                const isUrgent = request.status === "pending" && age > 5;
                const typeInfo = getRequestTypeInfo(request.type);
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
                                Table {request.tableNumber}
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
                              {formatTime(request.timestamp)}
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
                              {request.type}
                            </div>
                            {request.note && (
                              <div className="text-sm sm:text-base text-gray-600 italic bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                                "{request.note}"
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
