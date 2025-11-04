import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Users, Bell, QrCode, Smartphone, Sparkles, Zap, CheckCircle, ShieldCheck } from "lucide-react";
import { useRouter } from "next/router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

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
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 relative overflow-hidden">
      <Header />
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
        <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-yellow-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "2s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center space-y-6 mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-full border border-orange-200 text-orange-700 font-medium text-sm mb-4">
              <Sparkles className="w-4 h-4" />
              Modern Restaurant Service Platform
            </div>
            
            <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 bg-clip-text text-transparent leading-tight">
              Service Made Simple
            </h1>
            
            <p className="text-xl md:text-2xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Seamless communication between guests and staff with real-time notifications and elegant design
            </p>
          </div>

          {/* Feature Alert */}
          <Alert className="mb-12 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 shadow-lg">
            <Smartphone className="h-5 w-5 text-blue-600" />
            <AlertDescription className="text-left ml-2">
              <strong className="text-blue-900">Mobile-First Design:</strong> Optimized for all devices with push notifications, sound alerts, vibration feedback, and visual notifications. Works seamlessly on iOS and Android.
            </AlertDescription>
          </Alert>

          {/* Main Action Cards */}
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <Card className="card-hover border-2 border-orange-100 overflow-hidden group cursor-pointer bg-white/90 backdrop-blur-sm" onClick={() => router.push("/guest")}>
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400/10 to-pink-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Users className="w-10 h-10 text-white" />
                </div>
                <CardTitle className="text-3xl text-center">Guest Portal</CardTitle>
                <CardDescription className="text-lg text-center">
                  Quick and easy service requests from your table
                </CardDescription>
              </CardHeader>
              <CardContent className="relative">
                <Button className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 shadow-lg hover:shadow-xl transition-all" size="lg">
                  Enter as Guest
                </Button>
                <div className="mt-6 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Select your table number</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Choose service type</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Track request status</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="card-hover border-2 border-blue-100 overflow-hidden group cursor-pointer bg-white/90 backdrop-blur-sm" onClick={() => router.push("/staff/login")}>
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/10 to-indigo-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="relative">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <Bell className="w-10 h-10 text-white" />
                </div>
                <CardTitle className="text-3xl text-center">Staff Dashboard</CardTitle>
                <CardDescription className="text-lg text-center">
                  Real-time request management with live notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="relative">
                <Button className="w-full h-14 text-lg font-semibold bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 shadow-lg hover:shadow-xl transition-all" size="lg">
                  Staff Login
                  {pendingCount > 0 && (
                    <span className="ml-3 bg-red-500 text-white text-sm font-bold px-3 py-1 rounded-full animate-pulse">
                      {pendingCount}
                    </span>
                  )}
                </Button>
                <div className="mt-6 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span>Real-time notifications</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span>Accept & resolve requests</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Zap className="w-4 h-4 text-yellow-500" />
                    <span>Track response times</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Admin Access Card */}
          <Card className="mb-12 card-hover border-2 border-emerald-100 overflow-hidden group cursor-pointer bg-white/90 backdrop-blur-sm" onClick={() => router.push("/admin/login")}>
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/10 to-teal-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <CardHeader className="relative pb-4">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                  <ShieldCheck className="w-8 h-8 text-white" />
                </div>
                <div className="flex-1">
                  <CardTitle className="text-2xl mb-2">Admin Portal</CardTitle>
                  <CardDescription className="text-base">
                    Super admin access to manage staff and generate QR codes
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="relative">
              <Button className="w-full h-12 text-base font-semibold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-xl transition-all">
                Admin Login
              </Button>
            </CardContent>
          </Card>

          {/* How It Works Section */}
          <div className="mt-20">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
              <p className="text-lg text-gray-600">Simple, fast, and efficient service in three easy steps</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow border-2 border-orange-100">
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-pink-500 text-white rounded-2xl flex items-center justify-center font-bold text-2xl mb-6 shadow-md">
                    1
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-gray-900">Select Your Table</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Choose your table number or scan the QR code placed on your table for instant access
                  </p>
                </div>
              </div>
              
              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow border-2 border-blue-100">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-indigo-500 text-white rounded-2xl flex items-center justify-center font-bold text-2xl mb-6 shadow-md">
                    2
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-gray-900">Make a Request</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Select water, bill, assistance, or add a custom note to let staff know exactly what you need
                  </p>
                </div>
              </div>
              
              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow border-2 border-purple-100">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 text-white rounded-2xl flex items-center justify-center font-bold text-2xl mb-6 shadow-md">
                    3
                  </div>
                  <h3 className="text-xl font-bold mb-3 text-gray-900">Get Instant Service</h3>
                  <p className="text-gray-600 leading-relaxed">
                    Staff receives real-time notification and responds immediately to your request
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Features Footer */}
          <div className="mt-16 bg-gradient-to-r from-gray-50 to-gray-100 rounded-2xl p-8 shadow-inner">
            <h3 className="text-xl font-bold mb-6 text-gray-900 text-center">Mobile-Optimized Features</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Push Notifications</p>
                  <p className="text-sm text-gray-600">Desktop browser alerts when tab is inactive</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Sound Alerts</p>
                  <p className="text-sm text-gray-600">Audio notifications on all devices including iOS</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Vibration Feedback</p>
                  <p className="text-sm text-gray-600">Haptic response on mobile devices</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Visual Notifications</p>
                  <p className="text-sm text-gray-600">Always-visible toast messages on screen</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
