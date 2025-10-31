import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Bell, Utensils, QrCode } from "lucide-react";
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

          <div className="mt-12 p-6 bg-white rounded-lg shadow-sm border">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-6 text-left">
              <div>
                <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold mb-2">1</div>
                <h3 className="font-semibold mb-1">Select Your Table</h3>
                <p className="text-sm text-gray-600">Choose your table number from the guest interface</p>
              </div>
              <div>
                <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold mb-2">2</div>
                <h3 className="font-semibold mb-1">Make a Request</h3>
                <p className="text-sm text-gray-600">Select water, bill, assistance, or add a custom note</p>
              </div>
              <div>
                <div className="w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center font-bold mb-2">3</div>
                <h3 className="font-semibold mb-1">Get Service</h3>
                <p className="text-sm text-gray-600">Staff receives notification and responds to your request</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
