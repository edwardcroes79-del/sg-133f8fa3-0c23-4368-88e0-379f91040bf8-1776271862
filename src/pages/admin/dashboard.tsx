import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Users, QrCode, LogOut, Settings } from "lucide-react";
import { Header } from "@/components/Header";
import { isAuthenticated, logout, getCurrentSession } from "@/lib/auth";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");

  useEffect(() => {
    if (!isAuthenticated("super_admin")) {
      router.push("/admin/login");
      return;
    }
    
    const session = getCurrentSession();
    if (session) {
      setUsername(session.user.username);
    }
  }, [router]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const adminCards = [
    {
      title: "Staff Management",
      description: "Add, edit, or remove staff accounts",
      icon: Users,
      color: "from-blue-500 to-indigo-500",
      hoverColor: "hover:from-blue-600 hover:to-indigo-600",
      href: "/admin/staff-management",
    },
    {
      title: "QR Code Generator",
      description: "Create and manage table QR codes",
      icon: QrCode,
      color: "from-purple-500 to-pink-500",
      hoverColor: "hover:from-purple-600 hover:to-pink-600",
      href: "/qr-codes",
    },
    {
      title: "System Settings",
      description: "Configure system preferences and branding",
      icon: Settings,
      color: "from-emerald-500 to-teal-500",
      hoverColor: "hover:from-emerald-600 hover:to-teal-600",
      href: "/admin/settings",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      <Header />
      
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-teal-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
        <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-cyan-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "2s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <ShieldCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                    Admin Dashboard
                  </h1>
                  <p className="text-gray-600">Welcome back, {username}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 px-4 py-2">
                <ShieldCheck className="w-4 h-4 mr-2" />
                Super Admin
              </Badge>
              <Button
                variant="outline"
                onClick={handleLogout}
                className="bg-white/80 backdrop-blur-sm hover:bg-white"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {adminCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card
                  key={card.title}
                  className={`card-hover border-0 shadow-lg overflow-hidden bg-white/95 backdrop-blur-sm cursor-pointer transition-all ${
                    card.disabled ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                  onClick={() => !card.disabled && router.push(card.href)}
                >
                  <div className={`h-2 bg-gradient-to-r ${card.color}`}></div>
                  <CardHeader className="pb-4">
                    <div className={`w-14 h-14 bg-gradient-to-br ${card.color} rounded-2xl flex items-center justify-center mb-4 shadow-md`}>
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <CardTitle className="text-2xl">{card.title}</CardTitle>
                    <CardDescription className="text-base">
                      {card.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      className={`w-full bg-gradient-to-r ${card.color} ${card.hoverColor} shadow-md`}
                      disabled={card.disabled}
                    >
                      {card.disabled ? "Coming Soon" : "Open"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="mt-8 border-0 shadow-lg bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="text-xl">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                  <div className="flex items-center gap-3 mb-2">
                    <Users className="w-5 h-5 text-blue-600" />
                    <p className="text-sm font-medium text-gray-600">Total Staff</p>
                  </div>
                  <p className="text-3xl font-bold text-gray-900">-</p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl border border-purple-100">
                  <div className="flex items-center gap-3 mb-2">
                    <QrCode className="w-5 h-5 text-purple-600" />
                    <p className="text-sm font-medium text-gray-600">QR Codes</p>
                  </div>
                  <p className="text-3xl font-bold text-gray-900">-</p>
                </div>
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-100">
                  <div className="flex items-center gap-3 mb-2">
                    <Settings className="w-5 h-5 text-emerald-600" />
                    <p className="text-sm font-medium text-gray-600">System Status</p>
                  </div>
                  <p className="text-lg font-bold text-emerald-600">Active</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
