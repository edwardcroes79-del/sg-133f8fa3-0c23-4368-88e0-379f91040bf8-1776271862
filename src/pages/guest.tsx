import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Droplets, Receipt, HandHelping, Send, Check } from "lucide-react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { storage, Request } from "@/lib/storage";
import { PUSHER_EVENTS } from "@/lib/pusher";

export default function GuestPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [tableNumber, setTableNumber] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [currentRequest, setCurrentRequest] = useState<Request | null>(null);

  const requestTypes = [
    { id: "water", label: "Water", icon: Droplets, color: "bg-blue-100 text-blue-600 hover:bg-blue-200" },
    { id: "bill", label: "Bill", icon: Receipt, color: "bg-green-100 text-green-600 hover:bg-green-200" },
    { id: "assistance", label: "Assistance", icon: HandHelping, color: "bg-purple-100 text-purple-600 hover:bg-purple-200" },
  ];

  useEffect(() => {
    if (router.isReady && router.query.table) {
      const tableFromUrl = router.query.table as string;
      setTableNumber(tableFromUrl);
      toast({
        title: "Welcome!",
        description: `Table ${tableFromUrl} detected from QR code`,
      });
    }
  }, [router.isReady, router.query.table, toast]);

  useEffect(() => {
    if (submitted && currentRequest) {
      const interval = setInterval(() => {
        const requests = storage.getRequests();
        const updated = requests.find((r: Request) => r.id === currentRequest.id);
        if (updated && updated.status !== currentRequest.status) {
          setCurrentRequest(updated);
          if (updated.status === "accepted") {
            toast({
              title: "Request Accepted",
              description: "Staff is on the way to your table!",
            });
          } else if (updated.status === "resolved") {
            toast({
              title: "Request Completed",
              description: "Thank you for your patience!",
            });
          }
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [submitted, currentRequest, toast]);

  const handleSubmit = async () => {
    if (!tableNumber || !selectedType) return;

    const newRequest: Request = {
      id: Date.now().toString(),
      tableNumber,
      type: selectedType,
      note,
      status: "pending",
      timestamp: Date.now(),
    };

    storage.addRequest(newRequest);
    setCurrentRequest(newRequest);
    setSubmitted(true);

    // Trigger Pusher event for real-time notification
    try {
      await fetch("/api/pusher/trigger-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: PUSHER_EVENTS.NEW_REQUEST,
          data: newRequest,
        }),
      });
    } catch (error) {
      console.error("Failed to send real-time notification:", error);
    }

    toast({
      title: "Request Sent",
      description: "Your request has been sent to the staff",
    });
  };

  const handleNewRequest = () => {
    setSubmitted(false);
    setSelectedType("");
    setNote("");
    setCurrentRequest(null);
  };

  if (submitted && currentRequest) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
        <div className="container mx-auto px-4 py-8">
          <Button variant="ghost" onClick={() => router.push("/")} className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          <div className="max-w-2xl mx-auto">
            <Card className="border-2">
              <CardHeader className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <CardTitle className="text-2xl">Request Submitted</CardTitle>
                <CardDescription>Table {currentRequest.tableNumber}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center">
                  <Badge 
                    variant={
                      currentRequest.status === "resolved" ? "default" :
                      currentRequest.status === "accepted" ? "secondary" : "outline"
                    } 
                    className="text-lg px-4 py-2"
                  >
                    {currentRequest.status === "pending" && "⏳ Waiting for staff..."}
                    {currentRequest.status === "accepted" && "✅ Staff on the way!"}
                    {currentRequest.status === "resolved" && "✓ Completed"}
                  </Badge>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="font-semibold">Request:</span>
                    <span className="capitalize">{currentRequest.type}</span>
                  </div>
                  {currentRequest.note && (
                    <div className="flex flex-col gap-1">
                      <span className="font-semibold">Note:</span>
                      <span className="text-sm text-gray-600">{currentRequest.note}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="font-semibold">Status:</span>
                    <span className="capitalize">{currentRequest.status}</span>
                  </div>
                </div>

                {currentRequest.status !== "resolved" && (
                  <div className="text-center text-sm text-gray-600">
                    <p>Please wait, we'll be with you shortly.</p>
                    <p className="mt-2">This page will update automatically when your request is accepted.</p>
                  </div>
                )}

                {currentRequest.status === "resolved" && (
                  <Button onClick={handleNewRequest} className="w-full" size="lg">
                    Make Another Request
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      <div className="container mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => router.push("/")} className="mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl sm:text-3xl">Request Service</CardTitle>
              <CardDescription>Let our staff know what you need</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="table">Table Number</Label>
                <Input
                  id="table"
                  type="number"
                  placeholder="Enter your table number"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  min="1"
                />
              </div>

              <div className="space-y-2">
                <Label>What do you need?</Label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {requestTypes.map((type) => {
                    const Icon = type.icon;
                    return (
                      <button
                        key={type.id}
                        onClick={() => setSelectedType(type.id)}
                        className={`p-4 rounded-lg border-2 transition-all ${
                          selectedType === type.id
                            ? "border-orange-500 bg-orange-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-2 ${type.color}`}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-medium text-center">{type.label}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="note">Additional Note (Optional)</Label>
                <Textarea
                  id="note"
                  placeholder="Any special requests or details..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </div>

              <Button
                onClick={handleSubmit}
                disabled={!tableNumber || !selectedType}
                className="w-full"
                size="lg"
              >
                <Send className="w-4 h-4 mr-2" />
                Send Request
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
