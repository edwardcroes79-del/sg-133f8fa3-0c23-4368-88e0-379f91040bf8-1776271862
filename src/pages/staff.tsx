
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, X, Clock, Bell, BellOff } from "lucide-react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { storage, Request } from "@/lib/storage";
import { playNotificationSound, requestBrowserNotification, showBrowserNotification } from "@/lib/notifications";

export default function StaffPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [requests, setRequests] = useState<Request[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "accepted" | "resolved">("all");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const previousPendingCount = useRef(0);

  useEffect(() => {
    requestBrowserNotification();
  }, []);

  useEffect(() => {
    const loadRequests = () => {
      const stored = storage.getRequests();
      const sorted = stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp);
      
      const currentPendingCount = sorted.filter((r) => r.status === "pending").length;
      
      if (notificationsEnabled && currentPendingCount > previousPendingCount.current) {
        const newRequests = currentPendingCount - previousPendingCount.current;
        playNotificationSound();
        showBrowserNotification(
          "New Service Request",
          `${newRequests} new request${newRequests > 1 ? "s" : ""} waiting`
        );
        toast({
          title: "New Request",
          description: `${newRequests} new service request${newRequests > 1 ? "s" : ""}`,
        });
      }
      
      previousPendingCount.current = currentPendingCount;
      setRequests(sorted);
    };

    loadRequests();
    const interval = setInterval(loadRequests, 1000);
    return () => clearInterval(interval);
  }, [notificationsEnabled, toast]);

  const updateRequestStatus = (id: string, status: "accepted" | "resolved") => {
    storage.updateRequest(id, { status });
    const updated = requests.map((req) =>
      req.id === id ? { ...req, status } : req
    );
    setRequests(updated);
    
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

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const acceptedCount = requests.filter((r) => r.status === "accepted").length;

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const getRequestAge = (timestamp: number) => {
    const minutes = Math.floor((Date.now() - timestamp) / 60000);
    return minutes;
  };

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
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            >
              {notificationsEnabled ? (
                <Bell className="w-4 h-4 mr-2" />
              ) : (
                <BellOff className="w-4 h-4 mr-2" />
              )}
              {notificationsEnabled ? "Notifications On" : "Notifications Off"}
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
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Staff Dashboard</h1>
            <p className="text-gray-600">Manage incoming service requests in real-time</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <Card 
              className={`cursor-pointer hover:shadow-md transition-all ${
                pendingCount > 0 ? "ring-2 ring-orange-500 animate-pulse" : ""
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
