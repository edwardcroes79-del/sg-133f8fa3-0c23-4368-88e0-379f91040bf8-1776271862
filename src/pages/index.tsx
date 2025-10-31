
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, Bell, Utensils, QrCode, Smartphone } from "lucide-react";
import { useRouter } from "next/router";

export default function HomePage() {
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const updatePendingCount = () => {
      const requests = JSON.parse(localStorage.getItem("waiterRequests") || "[]");
      const pending = requests.filter((r: any) => r.status === "pending").length;
      setPendingCount(pending);
    };

    updatePendingCount();
    const interval = setInterval(updatePendingCount, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-5xl font-bold text-gray-900">Restaurant Service App</h1>
            <p className="text-xl text-gray-600">Quick service requests at your fingertips</p>
          </div>

          <Alert className="bg-blue-50 border-blue-200">
            <Smartphone className="h-4 w-4" />
            <AlertDescription className="text-left">
              <strong>Mobile-Optimized Notifications:</strong> Staff dashboard now supports push notifications on desktop and mobile browsers with sound alerts, vibration feedback, and visual notifications for all devices including iOS.
            </AlertDescription>
          </Alert>

          <div className="grid md:grid-cols-2 gap-6 mt-12">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => router.push("/guest")}>
              <CardHeader>
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-orange-600" />
                </div>
                <CardTitle className="text-2xl">Guest</CardTitle>
                <CardDescription className="text-base">
                  Request service from your table
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" size="lg">
                  Enter as Guest
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => router.push("/staff")}>
              <CardHeader>
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Bell className="w-8 h-8 text-blue-600" />
                </div>
                <CardTitle className="text-2xl">Staff Dashboard</CardTitle>
                <CardDescription className="text-base">
                  Manage incoming requests
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" size="lg" variant="secondary">
                  View Dashboard
                  {pendingCount > 0 && (
                    <span className="ml-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {pendingCount}
                    </span>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer mt-6" onClick={() => router.push("/qr-codes")}>
            <CardHeader>
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <QrCode className="w-8 h-8 text-purple-600" />
              </div>
              <CardTitle className="text-2xl">Generate QR Codes</CardTitle>
              <CardDescription className="text-base">
                Create QR codes for your tables so guests can scan and request service instantly
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" size="lg" variant="outline">
                Generate Table QR Codes
              </Button>
            </CardContent>
          </Card>

          <div className="mt-12 p-6 bg-white rounded-lg shadow-sm border">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-6 text-left">
              <div>
                <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold mb-2">1</div>
                <h3 className="font-semibold mb-1">Select Your Table</h3>
                <p className="text-sm text-gray-600">Choose your table number from the guest interface or scan a QR code</p>
              </div>
              <div>
                <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold mb-2">2</div>
                <h3 className="font-semibold mb-1">Make a Request</h3>
                <p className="text-sm text-gray-600">Select water, bill, assistance, or add a custom note</p>
              </div>
              <div>
                <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold mb-2">3</div>
                <h3 className="font-semibold mb-1">Get Service</h3>
                <p className="text-sm text-gray-600">Staff receives notification instantly and responds to your request</p>
              </div>
            </div>
          </div>

          <div className="mt-8 p-4 bg-gray-50 rounded-lg text-sm text-gray-600">
            <p className="font-semibold mb-2">Mobile Notification Features:</p>
            <ul className="list-disc list-inside space-y-1 text-left max-w-2xl mx-auto">
              <li>Push notifications for desktop browsers (Chrome, Firefox, Edge)</li>
              <li>Sound alerts for all devices including iOS Safari</li>
              <li>Vibration feedback on mobile devices</li>
              <li>Visual toast notifications always visible</li>
              <li>Works even when browser tab is in background</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
