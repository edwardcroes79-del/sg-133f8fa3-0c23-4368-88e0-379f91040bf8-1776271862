import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ShieldCheck, Users, QrCode, LogOut, Settings, Database, Upload, CheckCircle, AlertCircle, Copy, Check, ExternalLink, ArrowRight } from "lucide-react";
import { Header } from "@/components/Header";
import { isAuthenticated, logout, getCurrentSession } from "@/lib/auth";
import { migrateToSupabase } from "@/lib/supabase-migration";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useToast } from "@/hooks/use-toast";

export default function AdminDashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationComplete, setMigrationComplete] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  useEffect(() => {
    if (!isAuthenticated("super_admin")) {
      router.push("/admin/login");
      return;
    }
    
    const session = getCurrentSession();
    if (session) {
      setUsername(session.user.username);
    }

    setSupabaseConfigured(isSupabaseConfigured());
  }, [router]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  const copySqlToClipboard = async () => {
    const sqlScript = `-- Restaurant App Database Schema
-- Run this script in your Supabase SQL Editor

-- Create requests table
CREATE TABLE IF NOT EXISTS requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INTEGER NOT NULL,
  request_type TEXT NOT NULL,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'resolved')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_by TEXT,
  accepted_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Create settings table
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create staff table
CREATE TABLE IF NOT EXISTS staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('staff', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create tables (QR codes) table
CREATE TABLE IF NOT EXISTS table_qr (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number INTEGER UNIQUE NOT NULL,
  qr_code TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_table_number ON requests(table_number);
CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key);
CREATE INDEX IF NOT EXISTS idx_staff_username ON staff(username);
CREATE INDEX IF NOT EXISTS idx_table_qr_table_number ON table_qr(table_number);

-- Enable Row Level Security (RLS)
ALTER TABLE requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE table_qr ENABLE ROW LEVEL SECURITY;

-- Create policies (allow all operations - adjust for production security)
CREATE POLICY "Allow all operations on requests" ON requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on settings" ON settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on staff" ON staff FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on table_qr" ON table_qr FOR ALL USING (true) WITH CHECK (true);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to auto-update updated_at
CREATE TRIGGER update_requests_updated_at BEFORE UPDATE ON requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();`;

    try {
      await navigator.clipboard.writeText(sqlScript);
      setSqlCopied(true);
      toast({
        title: "SQL Script Copied!",
        description: "The SQL script has been copied to your clipboard.",
      });
      setTimeout(() => setSqlCopied(false), 3000);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Please manually copy the SQL script from the file.",
        variant: "destructive",
      });
    }
  };

  const handleMigration = async () => {
    if (!supabaseConfigured) {
      toast({
        title: "Supabase Not Configured",
        description: "Please complete the Supabase setup first.",
        variant: "destructive",
      });
      return;
    }

    setIsMigrating(true);
    try {
      const result = await migrateToSupabase();
      
      if (result.success) {
        setMigrationComplete(true);
        toast({
          title: "Migration Complete!",
          description: result.message,
        });
      } else {
        toast({
          title: "Migration Info",
          description: result.message,
        });
      }
    } catch (error) {
      toast({
        title: "Migration Failed",
        description: "An error occurred during migration. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsMigrating(false);
    }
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

          {!supabaseConfigured && (
            <Alert className="mb-6 border-amber-200 bg-amber-50">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              <AlertDescription className="text-amber-800">
                <strong>Action Required:</strong> Complete the Supabase setup below to enable real-time features and database synchronization.
              </AlertDescription>
            </Alert>
          )}

          <Card className="mb-8 border-0 shadow-lg bg-white/95 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl flex items-center gap-2">
                    <Database className="w-6 h-6" />
                    Supabase Database Setup
                  </CardTitle>
                  <CardDescription className="mt-2">
                    Set up your Supabase database for real-time synchronization and data persistence
                  </CardDescription>
                </div>
                {supabaseConfigured && (
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Connected
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Visual Setup Wizard CTA */}
              <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 p-6 rounded-2xl text-white shadow-lg">
                <div className="flex flex-col md:flex-row items-center gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold mb-2">🚀 Visual Setup Wizard</h3>
                    <p className="text-emerald-50">
                      Follow our step-by-step visual guide to set up your Supabase database in just 3 simple steps!
                    </p>
                  </div>
                  <Button
                    onClick={() => router.push("/admin/setup")}
                    size="lg"
                    className="bg-white text-emerald-600 hover:bg-emerald-50 shadow-md flex-shrink-0"
                  >
                    Start Setup Wizard
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </div>

              {/* Manual Setup Instructions (Alternative) */}
              <div className="border-t pt-6">
                <p className="text-sm text-gray-500 mb-4 text-center">Or set up manually:</p>
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-200">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 bg-blue-500 text-white rounded-full text-sm">1</span>
                  Run SQL Schema in Supabase
                </h3>
                <ol className="text-sm text-gray-700 space-y-3 ml-8 list-decimal">
                  <li>
                    Go to your{" "}
                    <a 
                      href="https://supabase.com/dashboard/project/eqbfzmsjjmuyydsdeehx" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      Supabase Dashboard
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </li>
                  <li>Click on <strong>SQL Editor</strong> in the left sidebar</li>
                  <li>Click <strong>New Query</strong></li>
                  <li>Copy the SQL script below and paste it into the editor</li>
                  <li>Click <strong>Run</strong> to create all necessary tables</li>
                </ol>
                
                <div className="mt-4">
                  <Button
                    onClick={copySqlToClipboard}
                    variant="outline"
                    className="w-full justify-center"
                  >
                    {sqlCopied ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        SQL Script Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy SQL Script to Clipboard
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Or find the script in: <code className="bg-gray-100 px-2 py-1 rounded">src/lib/supabase-init.sql</code>
                  </p>
                </div>
              </div>

              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-200">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 bg-emerald-500 text-white rounded-full text-sm">2</span>
                  Migrate Existing Data
                </h3>
                
                {migrationComplete ? (
                  <div className="flex items-center gap-3 p-4 bg-white rounded-xl border border-green-200">
                    <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-green-900">Migration Complete!</p>
                      <p className="text-sm text-green-700">Your data has been successfully migrated to Supabase</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <ul className="text-sm text-gray-700 space-y-2 mb-4 ml-8 list-disc">
                      <li>Transfers all requests from localStorage to Supabase database</li>
                      <li>Migrates system settings and QR codes</li>
                      <li>Enables real-time synchronization across all devices</li>
                      <li>Safe to run multiple times (won't create duplicates)</li>
                    </ul>
                    <Button
                      onClick={handleMigration}
                      disabled={isMigrating || !supabaseConfigured}
                      className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {isMigrating ? "Migrating..." : "Migrate Data to Supabase"}
                    </Button>
                    {!supabaseConfigured && (
                      <p className="text-xs text-amber-600 mt-2 text-center">
                        Complete step 1 first before migrating data
                      </p>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {adminCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card
                  key={card.title}
                  className="card-hover border-0 shadow-lg overflow-hidden bg-white/95 backdrop-blur-sm cursor-pointer transition-all"
                  onClick={() => router.push(card.href)}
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
                    >
                      Open
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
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
                    <Database className="w-5 h-5 text-emerald-600" />
                    <p className="text-sm font-medium text-gray-600">Database Status</p>
                  </div>
                  <p className="text-lg font-bold text-emerald-600">
                    {supabaseConfigured ? "Connected" : "Not Connected"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
