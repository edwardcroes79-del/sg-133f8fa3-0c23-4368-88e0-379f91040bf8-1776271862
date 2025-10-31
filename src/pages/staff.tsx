
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Check, X, Clock } from "lucide-react";
import { useRouter } from "next/router";

interface Request {
  id: string;
  tableNumber: string;
  type: string;
  note: string;
  status: "pending" | "accepted" | "resolved";
  timestamp: number;
}

export default function StaffPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<Request[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "accepted" | "resolved">("all");

  useEffect(() => {
    const loadRequests = () => {
      const stored = JSON.parse(localStorage.getItem("waiterRequests") || "[]");
      setRequests(stored.sort((a: Request, b: Request) => b.timestamp - a.timestamp));
    };

    loadRequests();
    const interval = setInterval(loadRequests, 1000);
    return () => clearInterval(interval);
  }, []);

  const updateRequestStatus = (id: string, status: "accepted" | "resolved") => {
    const updated = requests.map((req) =>
      req.id === id ? { ...req, status } : req
    );
    localStorage.setItem("waiterRequests", JSON.stringify(updated));
    setRequests(updated);
  };

  const deleteRequest = (id: string) => {
    const updated = requests.filter((req) => req.id !== id);
    localStorage.setItem("waiterRequests", JSON.stringify(updated));
    setRequests(updated);
  };

  const clearAll = () => {
    localStorage.setItem("waiterRequests", "[]");
    setRequests([]);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <Button variant="ghost" onClick={() => router.push("/")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          {requests.length > 0 && (
            <Button variant="outline" onClick={clearAll} size="sm">
              Clear All
            </Button>
          )}
        </div>

        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Staff Dashboard</h1>
            <p className="text-gray-600">Manage incoming service requests</p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6">
            <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setFilter("pending")}>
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

          <div className="flex gap-2 mb-6">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
            >
              All
            </Button>
            <Button
              variant={filter === "pending" ? "default" : "outline"}
              onClick={() => setFilter("pending")}
            >
              Pending
            </Button>
            <Button
              variant={filter === "accepted" ? "default" : "outline"}
              onClick={() => setFilter("accepted")}
            >
              In Progress
            </Button>
            <Button
              variant={filter === "resolved" ? "default" : "outline"}
              onClick={() => setFilter("resolved")}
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
              filteredRequests.map((request) => (
                <Card key={request.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="text-2xl font-bold text-gray-900">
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
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="text-lg font-semibold capitalize text-gray-700">
                            {request.type}
                          </div>
                          {request.note && (
                            <div className="text-gray-600 italic">"{request.note}"</div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 ml-4">
                        {request.status === "pending" && (
                          <Button
                            onClick={() => updateRequestStatus(request.id, "accepted")}
                            size="sm"
                          >
                            Accept
                          </Button>
                        )}
                        {request.status === "accepted" && (
                          <Button
                            onClick={() => updateRequestStatus(request.id, "resolved")}
                            size="sm"
                            variant="default"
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
                          >
                            <X className="w-4 h-4 mr-1" />
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
