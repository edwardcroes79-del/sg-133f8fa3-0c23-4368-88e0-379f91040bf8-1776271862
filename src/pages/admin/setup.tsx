import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Database, Copy, Check, ExternalLink, CheckCircle, Circle, ArrowRight, ArrowLeft, AlertCircle } from "lucide-react";
import { Header } from "@/components/Header";
import { isSupabaseConfigured } from "@/lib/supabase";
import { migrateToSupabase, initializeDatabase } from "@/lib/supabase-migration";
import { useToast } from "@/hooks/use-toast";

export default function SetupPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [sqlCopied, setSqlCopied] = useState(false);
  const [schemaCreated, setSchemaCreated] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [migrationComplete, setMigrationComplete] = useState(false);
  const [initializationComplete, setInitializationComplete] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);

  // Check Supabase configuration only on client-side after mount
  useEffect(() => {
    setMounted(true);
    setSupabaseConfigured(isSupabaseConfigured());
  }, []);

  // Show loading state during hydration
  if (!mounted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading setup...</p>
        </div>
      </div>
    );
  }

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

  const copySqlToClipboard = async () => {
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
        description: "Please manually copy the SQL script.",
        variant: "destructive",
      });
    }
  };

  const handleMigration = async () => {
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

  const handleAutoSetup = async () => {
    setIsInitializing(true);
    try {
      // Step 1: Initialize database schema
      toast({
        title: "Creating Database Tables...",
        description: "Please wait while we set up your database schema.",
      });

      const initResult = await initializeDatabase();
      
      if (!initResult.success) {
        toast({
          title: "Schema Creation Failed",
          description: initResult.message,
          variant: "destructive",
        });
        setIsInitializing(false);
        return;
      }

      setInitializationComplete(true);
      toast({
        title: "Database Schema Created!",
        description: "Now migrating your existing data...",
      });

      // Step 2: Migrate existing data
      const migrationResult = await migrateToSupabase();
      
      if (migrationResult.success) {
        setMigrationComplete(true);
        toast({
          title: "Setup Complete!",
          description: "Your database is ready and all data has been migrated.",
        });
        setCurrentStep(3);
      } else {
        toast({
          title: "Migration Info",
          description: migrationResult.message,
        });
      }
    } catch (error) {
      toast({
        title: "Setup Failed",
        description: "An error occurred during automatic setup. Please try manual setup.",
        variant: "destructive",
      });
    } finally {
      setIsInitializing(false);
    }
  };

  const steps = [
    {
      number: 1,
      title: "Copy SQL Script",
      description: "Copy the database schema to your clipboard",
    },
    {
      number: 2,
      title: "Run in Supabase",
      description: "Execute the script in your Supabase SQL Editor",
    },
    {
      number: 3,
      title: "Migrate Data",
      description: "Transfer existing data to Supabase",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      <Header />
      
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-teal-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <Button
              variant="outline"
              onClick={() => router.push("/admin/dashboard")}
              className="mb-4 bg-white/80 backdrop-blur-sm hover:bg-white"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Database className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent">
                  Supabase Database Setup
                </h1>
                <p className="text-gray-600">Complete these steps to enable real-time features</p>
              </div>
            </div>

            <div className="flex items-center gap-4 mb-8">
              {steps.map((step, index) => (
                <div key={step.number} className="flex items-center flex-1">
                  <div className="flex items-center gap-3 flex-1">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                        currentStep > step.number
                          ? "bg-green-500 text-white"
                          : currentStep === step.number
                          ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg"
                          : "bg-gray-200 text-gray-500"
                      }`}
                    >
                      {currentStep > step.number ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : (
                        step.number
                      )}
                    </div>
                    <div className="hidden sm:block">
                      <p className="text-sm font-medium text-gray-900">{step.title}</p>
                      <p className="text-xs text-gray-500">{step.description}</p>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className="w-full h-1 bg-gray-200 mx-2">
                      <div
                        className={`h-full transition-all ${
                          currentStep > step.number ? "bg-green-500 w-full" : "bg-gray-200 w-0"
                        }`}
                      ></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {!supabaseConfigured && (
            <Alert className="mb-6 border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <strong>Configuration Missing:</strong> Supabase environment variables are not configured. Please add them to your .env.local file.
              </AlertDescription>
            </Alert>
          )}

          {/* Add One-Click Setup Card */}
          {supabaseConfigured && currentStep === 1 && (
            <Card className="mb-6 border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 shadow-xl">
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  Automatic Setup (Recommended)
                </CardTitle>
                <CardDescription className="text-base">
                  Let us handle everything automatically. This will create all database tables and migrate your existing data in one click.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={handleAutoSetup}
                  disabled={isInitializing}
                  size="lg"
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg text-lg py-6"
                >
                  {isInitializing ? (
                    <>
                      <Circle className="w-6 h-6 mr-3 animate-spin" />
                      Setting Up Database...
                    </>
                  ) : (
                    <>
                      <Database className="w-6 h-6 mr-3" />
                      Complete Setup Automatically
                    </>
                  )}
                </Button>
                
                <div className="mt-4 text-center">
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentStep(1)}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    Or follow manual setup steps below
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === 1 && (
            <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Step 1: Copy SQL Schema</CardTitle>
                <CardDescription>
                  Copy the database schema script to your clipboard
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-gray-50 p-6 rounded-xl border-2 border-dashed border-gray-300">
                  <pre className="text-xs overflow-x-auto max-h-96 overflow-y-auto text-gray-700">
                    {sqlScript}
                  </pre>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={copySqlToClipboard}
                    className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md"
                    size="lg"
                  >
                    {sqlCopied ? (
                      <>
                        <Check className="w-5 h-5 mr-2" />
                        Copied to Clipboard!
                      </>
                    ) : (
                      <>
                        <Copy className="w-5 h-5 mr-2" />
                        Copy SQL Script
                      </>
                    )}
                  </Button>
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={() => setCurrentStep(2)}
                    disabled={!sqlCopied}
                    size="lg"
                  >
                    Next: Run in Supabase
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === 2 && (
            <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Step 2: Run SQL in Supabase</CardTitle>
                <CardDescription>
                  Execute the script in your Supabase SQL Editor
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert className="border-blue-200 bg-blue-50">
                  <Database className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    The script is already copied to your clipboard from Step 1
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                    <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                      1
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">Open Supabase SQL Editor</p>
                      <a
                        href="https://supabase.com/dashboard/project/eqbfzmsjjmuyydsdeehx/sql/new"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-blue-600 hover:underline"
                      >
                        Open SQL Editor in New Tab
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                    <div className="w-8 h-8 bg-purple-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                      2
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">Paste the SQL Script</p>
                      <p className="text-sm text-gray-700">
                        In the SQL Editor, paste the script you copied in Step 1 (or copy it again below)
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={copySqlToClipboard}
                        className="mt-2"
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copy Again
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-200">
                    <div className="w-8 h-8 bg-emerald-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                      3
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">Click "Run" Button</p>
                      <p className="text-sm text-gray-700">
                        Click the <strong>Run</strong> button in the Supabase SQL Editor to create all tables
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
                    <div className="w-8 h-8 bg-amber-500 text-white rounded-full flex items-center justify-center flex-shrink-0 font-semibold">
                      4
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">Verify Success</p>
                      <p className="text-sm text-gray-700">
                        You should see a success message in Supabase. Check that all tables were created successfully.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                    size="lg"
                  >
                    <ArrowLeft className="w-5 h-5 mr-2" />
                    Back
                  </Button>
                  <Button
                    onClick={() => {
                      setSchemaCreated(true);
                      setCurrentStep(3);
                    }}
                    className="flex-1"
                    size="lg"
                  >
                    I've Created the Schema
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {currentStep === 3 && (
            <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-2xl">Step 3: Migrate Existing Data</CardTitle>
                <CardDescription>
                  Transfer your existing data from localStorage to Supabase
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {migrationComplete ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
                      <CheckCircle className="w-12 h-12 text-green-600" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">Setup Complete!</h3>
                    <p className="text-gray-600 text-center mb-8 max-w-md">
                      Your database is now configured and all data has been migrated to Supabase. 
                      You can now enjoy real-time synchronization across all devices!
                    </p>
                    <Button
                      onClick={() => router.push("/admin/dashboard")}
                      size="lg"
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md"
                    >
                      Go to Dashboard
                    </Button>
                  </div>
                ) : (
                  <>
                    <Alert className="border-emerald-200 bg-emerald-50">
                      <Database className="h-4 w-4 text-emerald-600" />
                      <AlertDescription className="text-emerald-800">
                        This will transfer all service requests, settings, and QR codes to your Supabase database
                      </AlertDescription>
                    </Alert>

                    <div className="space-y-4">
                      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-6 rounded-xl border border-emerald-200">
                        <h3 className="font-semibold text-gray-900 mb-4">What will be migrated:</h3>
                        <ul className="space-y-2 text-sm text-gray-700">
                          <li className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            All service requests (pending, accepted, resolved)
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            System settings and custom request types
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            Table QR codes
                          </li>
                          <li className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            Business information and footer content
                          </li>
                        </ul>
                      </div>

                      <div className="bg-blue-50 p-6 rounded-xl border border-blue-200">
                        <h3 className="font-semibold text-gray-900 mb-2">Safe to Run Multiple Times</h3>
                        <p className="text-sm text-gray-700">
                          This migration is safe to run multiple times. It won't create duplicate records.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setCurrentStep(2)}
                        size="lg"
                      >
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        Back
                      </Button>
                      <Button
                        onClick={handleMigration}
                        disabled={isMigrating || !supabaseConfigured}
                        className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-md"
                        size="lg"
                      >
                        {isMigrating ? (
                          <>
                            <Circle className="w-5 h-5 mr-2 animate-spin" />
                            Migrating Data...
                          </>
                        ) : (
                          <>
                            <Database className="w-5 h-5 mr-2" />
                            Start Migration
                          </>
                        )}
                      </Button>
                    </div>

                    {!supabaseConfigured && (
                      <Alert className="border-amber-200 bg-amber-50">
                        <AlertCircle className="h-4 w-4 text-amber-600" />
                        <AlertDescription className="text-amber-800">
                          Supabase is not properly configured. Please check your environment variables.
                        </AlertDescription>
                      </Alert>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
