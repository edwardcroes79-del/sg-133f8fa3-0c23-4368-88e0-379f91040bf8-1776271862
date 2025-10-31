import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ArrowLeft, Check, X, Clock, Bell, BellOff, AlertCircle, CheckCircle, Volume2 } from "lucide-react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { storage, Request } from "@/lib/storage";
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
  const previousPendingCount = useRef(0);
  const hasRequestedPermission = useRef(false);

  // Check notification permission on mount
  useEffect(() => {
    if (isNotificationSupported()) {
      const permission = getNotificationPermission();
      setNotificationPermission(permission);
      setShowNotificationBanner(permission !== "granted");
    } else {
      setShowNotificationBanner(true);
    }
  }, []);

  // Request notification permission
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

    // Update permission state
    if (isNotificationSupported()) {
      setNotificationPermission(getNotificationPermission());
    }

    setTimeout(() => {
      hasRequestedPermission.current = false;
    }, 2000);
  };

  // Test notification
  const handleTestNotification = () => {
    const result = sendTestNotification();
    toast({
      title: result.success ? "Test Sent" : "Test Alert",
      description: result.message,
    });
  };

  // Force refresh function
  const forceRefresh = () => {
    const stored = storage.getRequests();
    const sorted = stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp);
    const newPendingCount = sorted.filter((r) => r.status === "pending").length;
    
    setCurrentPendingCount(newPendingCount);
    setRequests(sorted);
    setLastUpdate(new Date());
    
    // Trigger animation if count increased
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

  // Page Visibility API - refresh when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Page became visible, force refresh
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
      
      // Update state immediately
      setCurrentPendingCount(newPendingCount);
      setRequests(sorted);
      setLastUpdate(new Date());
      
      // Detect if pending count increased
      if (newPendingCount > previousPendingCount.current) {
        // Trigger animation
        setPendingCountChanged(true);
        setTimeout(() => setPendingCountChanged(false), 2000);
        
        // Show notification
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
        
        // Update the reference after comparison
        previousPendingCount.current = newPendingCount;
      }
    };

    loadRequests();
    // Reduced interval to 500ms for more responsive mobile updates
    const interval = setInterval(loadRequests, 500);
    
    // Set up Pusher real-time connection
    const pusher = getPusherClient();
    if (pusher) {
      const channel = pusher.subscribe(PUSHER_CHANNEL);
      
      // Monitor connection state
      pusher.connection.bind("connected", () => {
        setIsConnected(true);
      });
      
      pusher.connection.bind("disconnected", () => {
        setIsConnected(false);
      });
      
      pusher.connection.bind("unavailable", () => {
        setIsConnected(false);
      });
      
      channel.bind(PUSHER_EVENTS.NEW_REQUEST, (data: Request) => {
        // Force immediate reload to get the latest state
        const stored = storage.getRequests();
        const sorted = stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp);
        const newPendingCount = sorted.filter((r) => r.status === "pending").length;
        
        // Update state immediately
        setCurrentPendingCount(newPendingCount);
        setRequests(sorted);
        setLastUpdate(new Date());
        
        // Trigger animation if count increased
        if (newPendingCount > previousPendingCount.current) {
          setPendingCountChanged(true);
          setTimeout(() => setPendingCountChanged(false), 2000);
          
          // Update reference
          previousPendingCount.current = newPendingCount;
        }
        
        // Show notification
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
        channel.unbind_all();
        channel.unsubscribe();
        pusher.connection.unbind_all();
        clearInterval(interval);
      };
    }

    return () => clearInterval(interval);
  }, [notificationsEnabled, toast]);

  const updateRequestStatus = async (id: string, status: "accepted" | "resolved") => {
    storage.updateRequest(id, { status });
    const updated = requests.map((req) =>
      req.id === id ? { ...req, status } : req
    );
    setRequests(updated);
    
    // Trigger Pusher event for status update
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
    
    // Vibrate on mobile when accepting request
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

  // Detect if iOS
  const isIOS = typeof window !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => router.push("/")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={forceRefresh}
              title="Refresh requests"
            >
              <Clock className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            >
              {notificationsEnabled ? (
                <Bell className="w-4 h-4 mr-2" />
              ) : (
                <BellOff className="w-4 h-4 mr-2" />
              )}
              {notificationsEnabled ? "Alerts On" : "Alerts Off"}
            </Button>
            {requests.length > 0 && (
              <Button variant="outline" onClick={clearAll} size="sm">
                Clear All
              </Button>
            )}
          </div>
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">Staff Dashboard</h1>
                <p className="text-gray-600">Manage incoming service requests in real-time</p>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-yellow-500"}`} />
                <span className="text-gray-600">
                  {isConnected ? "Live" : "Polling"} • Updated {getTimeSinceUpdate()}
                </span>
              </div>
            </div>
          </div>

          {/* Notification Permission Banner */}
          {showNotificationBanner && (
            <Alert className="mb-6">
              {notificationPermission === "granted" ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertTitle>
                {isIOS 
                  ? "Mobile Alerts Active" 
                  : notificationPermission === "denied" 
                    ? "Notifications Blocked"
                    : "Enable Notifications"}
              </AlertTitle>
              <AlertDescription className="space-y-3">
                {isIOS ? (
                  <>
                    <p className="text-sm">
                      iOS Safari doesn't support browser notifications, but you'll still receive:
                    </p>
                    <ul className="text-sm list-disc list-inside space-y-1 ml-2">
                      <li>Sound alerts when new requests arrive</li>
                      <li>Vibration feedback (if enabled on your device)</li>
                      <li>Visual toast notifications on screen</li>
                    </ul>
                  </>
                ) : notificationPermission === "denied" ? (
                  <>
                    <p className="text-sm">
                      Notifications are blocked. To enable them:
                    </p>
                    <ol className="text-sm list-decimal list-inside space-y-1 ml-2">
                      <li>Click the lock icon in your browser's address bar</li>
                      <li>Find "Notifications" and set to "Allow"</li>
                      <li>Refresh this page</li>
                    </ol>
                    <p className="text-sm text-gray-600">
                      You'll still receive sound alerts and visual notifications on this page.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm">
                      Enable browser notifications to get alerts even when this tab is in the background.
                    </p>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" onClick={handleRequestNotifications}>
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
              className={`cursor-pointer hover:shadow-md transition-all ${
                pendingCountChanged ? "ring-2 ring-orange-500 animate-pulse" : ""
              }`}
              onClick={() => setFilter("pending")}
            >
              <CardHeader className="pb-3">
                <CardDescription>Pending</CardDescription>
                <CardTitle className="text-3xl text-orange-600">{pendingCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("accepted")}>
              <CardHeader className="pb-3">
                <CardDescription>In Progress</CardDescription>
                <CardTitle className="text-3xl text-blue-600">{acceptedCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("all")}>
              <CardHeader className="pb-3">
                <CardDescription>Total Today</CardDescription>
                <CardTitle className="text-3xl text-gray-600">{requests.length}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <div className="flex flex-wrap gap-2 mb-6">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
              size="sm"
            >
              All
            </Button>
            <Button
              variant={filter === "pending" ? "default" : "outline"}
              onClick={() => setFilter("pending")}
              size="sm"
            >
              Pending
            </Button>
            <Button
              variant={filter === "accepted" ? "default" : "outline"}
              onClick={() => setFilter("accepted")}
              size="sm"
            >
              In Progress
            </Button>
            <Button
              variant={filter === "resolved" ? "default" : "outline"}
              onClick={() => setFilter("resolved")}
              size="sm"
            >
              Resolved
            </Button>
          </div>

          <div className="space-y-4">
            {filteredRequests.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-gray-500">
                  No requests to display
                </CardContent>
              </Card>
            ) : (
              filteredRequests.map((request) => {
                const age = getRequestAge(request.timestamp);
                const isUrgent = request.status === "pending" && age > 5;
                
                return (
                  <Card 
                    key={request.id} 
                    className={`hover:shadow-md transition-shadow ${
                      isUrgent ? "border-red-500 border-2" : ""
                    }`}
                  >
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                        <div className="flex-1 w-full">
                          <div className="flex flex-wrap items-center gap-3 mb-2">
                            <div className="text-xl sm:text-2xl font-bold text-gray-900">
                              Table {request.tableNumber}
                            </div>
                            <Badge variant={
                              request.status === "resolved" ? "default" :
                              request.status === "accepted" ? "secondary" : "outline"
                            }>
                              {request.status}
                            </Badge>
                            <div className="flex items-center text-sm text-gray-500">
                              <Clock className="w-4 h-4 mr-1" />
                              {formatTime(request.timestamp)}
                              {age > 0 && ` (${age}m ago)`}
                            </div>
                            {isUrgent && (
                              <Badge variant="destructive" className="animate-pulse">
                                Urgent
                              </Badge>
                            )}
                          </div>
                          <div className="space-y-1">
                            <div className="text-base sm:text-lg font-semibold capitalize text-gray-700">
                              {request.type}
                            </div>
                            {request.note && (
                              <div className="text-sm sm:text-base text-gray-600 italic">"{request.note}"</div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2 w-full sm:w-auto">
                          {request.status === "pending" && (
                            <Button
                              onClick={() => updateRequestStatus(request.id, "accepted")}
                              size="sm"
                              className="flex-1 sm:flex-none"
                            >
                              Accept
                            </Button>
                          )}
                          {request.status === "accepted" && (
                            <Button
                              onClick={() => updateRequestStatus(request.id, "resolved")}
                              size="sm"
                              variant="default"
                              className="flex-1 sm:flex-none"
                            >
                              <Check className="w-4 h-4 mr-1" />
                              Resolve
                            </Button>
                          )}
                          {request.status === "resolved" && (
                            <Button
                              onClick={() => deleteRequest(request.id)}
                              size="sm"
                              variant="outline"
                              className="flex-1 sm:flex-none"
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
    </div>
  );
}
