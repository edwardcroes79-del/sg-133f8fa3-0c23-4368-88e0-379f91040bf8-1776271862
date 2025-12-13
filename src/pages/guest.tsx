import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Droplets, Receipt, HandHelping, Send, Check, Sparkles, Wifi, WifiOff, RefreshCw, ExternalLink } from "lucide-react";
import { useRouter } from "next/router";
import { useToast } from "@/hooks/use-toast";
import { storage, RequestType } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { Footer } from "@/components/Footer";

interface Request {
  id: string;
  table_number: number;
  request_type: string;
  notes?: string;
  status: "pending" | "accepted" | "resolved";
  created_at: string;
}

export default function GuestPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [tableNumber, setTableNumber] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [currentRequest, setCurrentRequest] = useState<Request | null>(null);
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Enhanced diagnostic states
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "connected" | "failed" | "disconnected">("disconnected");
  const [pollingCount, setPollingCount] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [diagnosticLog, setDiagnosticLog] = useState<string[]>([]);
  
  // Use ref to track the latest request for polling
  const currentRequestRef = useRef<Request | null>(null);

  // Update ref whenever currentRequest changes
  useEffect(() => {
    currentRequestRef.current = currentRequest;
  }, [currentRequest]);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = `[${timestamp}] ${message}`;
    console.log(logEntry);
    setDiagnosticLog(prev => [...prev.slice(-9), logEntry]); // Keep last 10 logs
  };

  const getIconComponent = (id: string) => {
    const iconMap: Record<string, typeof Droplets> = {
      water: Droplets,
      bill: Receipt,
      assistance: HandHelping
    };
    return iconMap[id] || HandHelping;
  };

  const getGradients = (index: number) => {
    const gradients = [
      { gradient: "from-blue-400 to-cyan-500", bgGradient: "from-blue-50 to-cyan-50" },
      { gradient: "from-green-400 to-emerald-500", bgGradient: "from-green-50 to-emerald-50" },
      { gradient: "from-purple-400 to-pink-500", bgGradient: "from-purple-50 to-pink-50" },
      { gradient: "from-orange-400 to-red-500", bgGradient: "from-orange-50 to-red-50" },
      { gradient: "from-indigo-400 to-blue-500", bgGradient: "from-indigo-50 to-blue-50" },
      { gradient: "from-pink-400 to-rose-500", bgGradient: "from-pink-50 to-rose-50" },
      { gradient: "from-teal-400 to-cyan-500", bgGradient: "from-teal-50 to-cyan-50" },
      { gradient: "from-amber-400 to-yellow-500", bgGradient: "from-amber-50 to-yellow-50" }
    ];
    return gradients[index % gradients.length];
  };

  useEffect(() => {
    const loadRequestTypes = async () => {
      try {
        const { data, error } = await supabase
          .from("settings")
          .select("value")
          .eq("key", "request_types")
          .maybeSingle();

        if (error) {
          console.error("Error loading request types from Supabase:", error);
          // Fall back to localStorage
          const defaultTypes = storage.getEnabledRequestTypes();
          setRequestTypes(defaultTypes);
          return;
        }

        if (data && data.value) {
          const types = Array.isArray(data.value) ? data.value : [];
          const enabledTypes = types.filter((t: RequestType) => t.enabled);
          setRequestTypes(enabledTypes);
        } else {
          // No data found, use defaults from localStorage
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

  // Enhanced real-time subscription + fallback polling with comprehensive diagnostics
  useEffect(() => {
    if (submitted && currentRequest) {
      addLog("🚀 Starting real-time setup...");
      
      // Check if Supabase is properly initialized
      if (!supabase) {
        addLog("❌ CRITICAL: Supabase client is NULL");
        setRealtimeStatus("failed");
        toast({
          title: "Real-time Updates Unavailable",
          description: "Supabase is not initialized. Check environment variables.",
          variant: "destructive",
        });
        return;
      }

      addLog(`✓ Supabase client initialized for request ${currentRequest.id}`);
      setRealtimeStatus("connecting");
      
      // Fallback polling mechanism (checks every 3 seconds)
      const pollInterval = setInterval(async () => {
        try {
          const latestRequest = currentRequestRef.current;
          if (!latestRequest) {
            return;
          }

          const pollNum = pollingCount + 1;
          setPollingCount(pollNum);
          
          addLog(`🔄 Poll #${pollNum}: Fetching status...`);
          
          const { data, error } = await supabase
            .from("requests")
            .select("*")
            .eq("id", latestRequest.id)
            .single();

          if (error) {
            addLog(`❌ Poll #${pollNum}: Error - ${error.message}`);
            return;
          }

          if (data) {
            addLog(`📊 Poll #${pollNum}: Status = ${data.status} (was ${latestRequest.status})`);
            
            if (data.status !== latestRequest.status) {
              addLog(`🎉 Poll #${pollNum}: STATUS CHANGED! ${latestRequest.status} → ${data.status}`);
              
              // Update state
              setCurrentRequest(data);
              setLastUpdate(new Date());

              // Show notification
              if (data.status === "accepted") {
                toast({
                  title: "Request Accepted! 🎉",
                  description: "Staff is on the way to your table!",
                });
              } else if (data.status === "resolved") {
                toast({
                  title: "Request Completed! ✓",
                  description: "Thank you for your patience!",
                });
              }
            }
          }
        } catch (error) {
          addLog(`❌ Polling exception: ${error}`);
        }
      }, 3000);

      // Real-time subscription setup with enhanced error handling
      const channelName = `request-updates-${currentRequest.id}`;
      addLog(`📡 Creating channel: ${channelName}`);
      
      const channel = supabase
        .channel(channelName, {
          config: {
            broadcast: { self: true },
            presence: { key: currentRequest.id },
          },
        })
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "requests",
            filter: `id=eq.${currentRequest.id}`,
          },
          (payload) => {
            addLog(`🔥 REAL-TIME EVENT RECEIVED!`);
            addLog(`   Old: ${JSON.stringify(payload.old)}`);
            addLog(`   New: ${JSON.stringify(payload.new)}`);
            
            const updated = payload.new as Request;
            setCurrentRequest(updated);
            setLastUpdate(new Date());
            
            const oldRequest = currentRequestRef.current;
            if (updated.status === "accepted" && oldRequest?.status !== "accepted") {
              toast({
                title: "Request Accepted! 🎉",
                description: "Staff is on the way to your table!",
              });
              addLog("🎉 Notified: Request accepted");
            } else if (updated.status === "resolved" && oldRequest?.status !== "resolved") {
              toast({
                title: "Request Completed! ✓",
                description: "Thank you for your patience!",
              });
              addLog("✅ Notified: Request resolved");
            }
          }
        )
        .subscribe((status, err) => {
          addLog(`📡 Subscription status changed: ${status}`);
          
          if (err) {
            addLog(`❌ Subscription error: ${JSON.stringify(err)}`);
            setRealtimeStatus("failed");
          }
          
          if (status === "SUBSCRIBED") {
            addLog("✅ ✅ ✅ REAL-TIME ACTIVE!");
            setRealtimeStatus("connected");
            toast({
              title: "Real-time Connected",
              description: "You'll get instant updates!",
            });
          } else if (status === "CHANNEL_ERROR") {
            addLog("❌ CHANNEL_ERROR - Check Replication settings!");
            setRealtimeStatus("failed");
            toast({
              title: "Real-time Failed",
              description: "Verify Replication is enabled in Supabase",
              variant: "destructive",
            });
          } else if (status === "TIMED_OUT") {
            addLog("⏱️ Subscription timed out");
            setRealtimeStatus("failed");
          } else if (status === "CLOSED") {
            addLog("🔌 Channel closed");
            setRealtimeStatus("disconnected");
          }
        });

      // Cleanup
      return () => {
        addLog(`🧹 Cleanup: Removing channel ${channelName}`);
        clearInterval(pollInterval);
        supabase.removeChannel(channel);
        setRealtimeStatus("disconnected");
        setPollingCount(0);
      };
    }
  }, [submitted, currentRequest?.id, toast]);

  const handleSubmit = async () => {
    if (!tableNumber || !selectedType || isLoading) return;

    setIsLoading(true);
    const selectedRequestType = requestTypes.find(rt => rt.id === selectedType);
    const requestLabel = selectedRequestType?.label || selectedType;

    try {
      const { data, error } = await supabase
        .from("requests")
        .insert([
          {
            table_number: parseInt(tableNumber),
            request_type: requestLabel,
            notes: note || null,
            status: "pending",
          },
        ])
        .select()
        .single();

      if (error) throw error;

      setCurrentRequest(data);
      setSubmitted(true);

      toast({
        title: "Request Sent",
        description: "Your request has been sent to the staff",
      });
    } catch (error) {
      console.error("Error submitting request:", error);
      toast({
        title: "Error",
        description: "Failed to send request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewRequest = () => {
    setSubmitted(false);
    setSelectedType("");
    setNote("");
    setCurrentRequest(null);
  };

  if (submitted && currentRequest) {
    const statusConfig = {
      pending: {
        icon: "⏳",
        text: "Waiting for staff...",
        gradient: "from-yellow-400 to-orange-500",
        bgGradient: "from-yellow-50 to-orange-50"
      },
      accepted: {
        icon: "🚀",
        text: "Staff on the way!",
        gradient: "from-blue-400 to-indigo-500",
        bgGradient: "from-blue-50 to-indigo-50"
      },
      resolved: {
        icon: "✓",
        text: "Completed",
        gradient: "from-green-400 to-emerald-500",
        bgGradient: "from-green-50 to-emerald-50"
      }
    };

    const config = statusConfig[currentRequest.status];

    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 right-10 w-64 h-64 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
          <div className="absolute bottom-20 left-10 w-64 h-64 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
        </div>

        <div className="container relative z-10 mx-auto px-4 py-8">
          <Button variant="ghost" onClick={() => router.push("/")} className="mb-6 hover:bg-white/50">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          <div className="max-w-2xl mx-auto space-y-4">
            {/* Enhanced Connection Status Diagnostic Panel */}
            <Alert className={`border-2 ${
              realtimeStatus === "connected" 
                ? "border-green-200 bg-green-50" 
                : realtimeStatus === "connecting"
                ? "border-blue-200 bg-blue-50"
                : "border-yellow-200 bg-yellow-50"
            }`}>
              <AlertDescription>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      {realtimeStatus === "connected" ? (
                        <>
                          <Wifi className="w-4 h-4 text-green-600" />
                          <span className="text-green-800 font-medium">Real-time: Connected ✓</span>
                        </>
                      ) : realtimeStatus === "connecting" ? (
                        <>
                          <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
                          <span className="text-blue-800 font-medium">Real-time: Connecting...</span>
                        </>
                      ) : (
                        <>
                          <WifiOff className="w-4 h-4 text-yellow-600" />
                          <span className="text-yellow-800 font-medium">Polling Mode Active</span>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-gray-600">
                      Polls: {pollingCount} {lastUpdate && `• Last: ${lastUpdate.toLocaleTimeString()}`}
                    </div>
                  </div>
                  
                  {/* Diagnostic Log Display */}
                  {diagnosticLog.length > 0 && (
                    <details className="pt-2 border-t border-gray-300">
                      <summary className="text-xs font-semibold text-gray-700 cursor-pointer hover:text-gray-900">
                        View Diagnostic Log ({diagnosticLog.length} entries)
                      </summary>
                      <div className="mt-2 bg-gray-900 text-green-400 p-3 rounded-lg text-xs font-mono max-h-40 overflow-y-auto">
                        {diagnosticLog.map((log, idx) => (
                          <div key={idx} className="mb-1">{log}</div>
                        ))}
                      </div>
                    </details>
                  )}
                  
                  {realtimeStatus !== "connected" && (
                    <div className="pt-2 border-t border-yellow-300">
                      <p className="text-sm text-yellow-800 mb-2">
                        <strong>Enable Instant Updates:</strong> Real-time replication may not be enabled or configured correctly.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-white hover:bg-yellow-50 border-yellow-400 text-yellow-800 hover:text-yellow-900"
                          onClick={() => window.open("https://supabase.com/dashboard/project/eqbfzmsjjmuyydsdeehx/database/replication", "_blank")}
                        >
                          <ExternalLink className="w-4 h-4 mr-2" />
                          Check Replication Settings
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-white hover:bg-blue-50 border-blue-400 text-blue-800 hover:text-blue-900"
                          onClick={() => window.location.reload()}
                        >
                          <RefreshCw className="w-4 h-4 mr-2" />
                          Refresh Page
                        </Button>
                      </div>
                      <p className="text-xs text-yellow-700 mt-2">
                        If replication is enabled, try refreshing the page or check browser console for errors
                      </p>
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>

            <Card className="border-0 shadow-2xl overflow-hidden bg-white/95 backdrop-blur-sm">
              <div className={`h-2 bg-gradient-to-r ${config.gradient}`}></div>
              <CardHeader className="text-center pb-4">
                <div className={`w-24 h-24 bg-gradient-to-br ${config.gradient} rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl animate-float`}>
                  <Check className="w-12 h-12 text-white" />
                </div>
                <CardTitle className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                  Request Submitted
                </CardTitle>
                <CardDescription className="text-xl mt-2">Table {currentRequest.table_number}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 px-6 pb-8">
                <div className="text-center">
                  <div className={`inline-block px-8 py-4 bg-gradient-to-r ${config.bgGradient} rounded-2xl border-2 border-white shadow-lg`}>
                    <div className="text-3xl mb-2">{config.icon}</div>
                    <div className="text-lg font-semibold text-gray-900">{config.text}</div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-2xl space-y-4 shadow-inner">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-gray-700">Request:</span>
                    <span className="capitalize text-lg font-medium text-gray-900">{currentRequest.request_type}</span>
                  </div>
                  {currentRequest.notes && (
                    <div className="flex flex-col gap-2 pt-2 border-t border-gray-200">
                      <span className="font-semibold text-gray-700">Note:</span>
                      <span className="text-base text-gray-600 italic bg-white p-3 rounded-lg">"{currentRequest.notes}"</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                    <span className="font-semibold text-gray-700">Status:</span>
                    <Badge className={`capitalize text-sm px-4 py-1 bg-gradient-to-r ${config.gradient} text-white border-0`}>
                      {currentRequest.status}
                    </Badge>
                  </div>
                </div>

                {currentRequest.status !== "resolved" && (
                  <div className="text-center p-6 bg-blue-50 rounded-2xl border border-blue-100">
                    <p className="text-gray-700 font-medium mb-2">Please wait, we'll be with you shortly.</p>
                    <p className="text-sm text-gray-600">This page will update automatically when your request is accepted.</p>
                  </div>
                )}

                {currentRequest.status === "resolved" && (
                  <Button 
                    onClick={handleNewRequest} 
                    className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 shadow-lg hover:shadow-xl transition-all" 
                    size="lg"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Remove Header component entirely - guests should only see service interface */}
      
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1.5s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-8">
        <Button variant="ghost" onClick={() => router.push("/")} className="mb-6 hover:bg-white/50">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <div className="max-w-2xl mx-auto">
          <Card className="border-0 shadow-2xl overflow-hidden bg-white/95 backdrop-blur-sm">
            <div className="h-2 bg-gradient-to-r from-orange-500 via-pink-500 to-purple-500"></div>
            <CardHeader className="pb-4">
              <CardTitle className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-orange-600 to-pink-600 bg-clip-text text-transparent">
                Request Service
              </CardTitle>
              <CardDescription className="text-lg text-gray-600">
                Let our staff know what you need
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8 px-6 pb-8">
              <div className="space-y-3">
                <Label htmlFor="table" className="text-base font-semibold text-gray-700">Table Number</Label>
                <Input
                  id="table"
                  type="number"
                  placeholder="Enter your table number"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  min="1"
                  className="h-14 text-lg border-2 focus:border-orange-500 rounded-xl"
                />
              </div>

              <div className="space-y-4">
                <Label className="text-base font-semibold text-gray-700">What do you need?</Label>
                <div className={`grid gap-4 ${requestTypes.length <= 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"}`}>
                  {requestTypes.map((type, index) => {
                    const Icon = getIconComponent(type.id);
                    const { gradient, bgGradient } = getGradients(index);
                    const isSelected = selectedType === type.id;
                    return (
                      <button
                        key={type.id}
                        onClick={() => setSelectedType(type.id)}
                        className={`group relative p-6 rounded-2xl border-2 transition-all duration-300 ${
                          isSelected
                            ? `border-transparent bg-gradient-to-br ${bgGradient} shadow-lg scale-105`
                            : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-md"
                        }`}
                      >
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 transition-all duration-300 ${
                          isSelected 
                            ? `bg-gradient-to-br ${gradient} shadow-lg` 
                            : "bg-gray-100 group-hover:bg-gray-200"
                        }`}>
                          {type.isDefault ? (
                            <Icon className={`w-8 h-8 ${isSelected ? "text-white" : "text-gray-600"}`} />
                          ) : (
                            <span className={`text-3xl ${isSelected ? "drop-shadow-lg" : ""}`}>{type.icon}</span>
                          )}
                        </div>
                        <p className={`text-base font-semibold text-center ${
                          isSelected ? "text-gray-900" : "text-gray-600"
                        }`}>
                          {type.label}
                        </p>
                        {isSelected && (
                          <div className="absolute top-3 right-3">
                            <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                              <Check className="w-4 h-4 text-white" />
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <Label htmlFor="note" className="text-base font-semibold text-gray-700">
                  Additional Note <span className="text-gray-400 font-normal">(Optional)</span>
                </Label>
                <Textarea
                  id="note"
                  placeholder="Any special requests or details..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={4}
                  className="text-base border-2 focus:border-orange-500 rounded-xl resize-none"
                />
              </div>

              <Button
                onClick={handleSubmit}
                disabled={!tableNumber || !selectedType || isLoading}
                className="w-full h-16 text-lg font-semibold bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all disabled:shadow-none"
                size="lg"
              >
                <Send className="w-5 h-5 mr-2" />
                {isLoading ? "Sending..." : "Send Request"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
}
