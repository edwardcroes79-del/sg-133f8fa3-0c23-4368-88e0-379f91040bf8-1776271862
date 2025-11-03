
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Download, Printer, QrCode, Sparkles, CheckCircle, ShieldCheck, AlertCircle } from "lucide-react";
import { useRouter } from "next/router";
import QRCodeLib from "qrcode";
import { Header } from "@/components/Header";
import { isAuthenticated } from "@/lib/auth";

export default function QRCodesPage() {
  const router = useRouter();
  const [numTables, setNumTables] = useState("10");
  const [qrCodes, setQrCodes] = useState<{ table: number; dataUrl: string }[]>([]);
  const [baseUrl, setBaseUrl] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    if (!isAuthenticated("super_admin")) {
      router.push("/admin/login");
      return;
    }
    setIsCheckingAuth(false);
  }, [router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 flex items-center justify-center">
        <Card className="border-0 shadow-lg bg-white/95 backdrop-blur-sm">
          <CardContent className="p-8 text-center">
            <ShieldCheck className="w-12 h-12 text-purple-500 mx-auto mb-4 animate-pulse" />
            <p className="text-lg text-gray-600">Verifying admin access...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const generateQRCodes = async () => {
    setIsGenerating(true);
    const count = parseInt(numTables) || 10;
    const codes: { table: number; dataUrl: string }[] = [];

    for (let i = 1; i <= count; i++) {
      const url = `${baseUrl}/guest?table=${i}`;
      try {
        const dataUrl = await QRCodeLib.toDataURL(url, {
          width: 400,
          margin: 2,
          color: {
            dark: "#1F2937",
            light: "#FFFFFF",
          },
        });
        codes.push({ table: i, dataUrl });
      } catch (error) {
        console.error("Error generating QR code:", error);
      }
    }

    setQrCodes(codes);
    setIsGenerating(false);
  };

  const downloadQRCode = (table: number, dataUrl: string) => {
    const link = document.createElement("a");
    link.download = `table-${table}-qr.png`;
    link.href = dataUrl;
    link.click();
  };

  const downloadAllQRCodes = () => {
    qrCodes.forEach(({ table, dataUrl }) => {
      setTimeout(() => downloadQRCode(table, dataUrl), table * 100);
    });
  };

  const printQRCodes = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 relative overflow-hidden">
      <Header />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "1s" }}></div>
        <div className="absolute -bottom-8 left-1/2 w-72 h-72 bg-orange-200 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-float" style={{ animationDelay: "2s" }}></div>
      </div>

      <div className="container relative z-10 mx-auto px-4 py-8">
        <div className="no-print mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => router.push("/admin/dashboard")} className="hover:bg-white/50">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
            <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 px-4 py-2">
              <ShieldCheck className="w-4 h-4 mr-2" />
              Admin Only
            </Badge>
          </div>
          {qrCodes.length > 0 && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={downloadAllQRCodes} className="bg-white/80 backdrop-blur-sm hover:bg-white">
                <Download className="w-4 h-4 mr-2" />
                Download All
              </Button>
              <Button onClick={printQRCodes} className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg">
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          )}
        </div>

        <div className="max-w-6xl mx-auto">
          <Alert className="no-print mb-6 bg-amber-50 border-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800">
              <span className="font-semibold">Admin Access Required:</span> This page is protected and only accessible to super administrators.
            </AlertDescription>
          </Alert>

          <Card className="no-print mb-8 border-0 shadow-2xl overflow-hidden bg-white/95 backdrop-blur-sm">
            <div className="h-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500"></div>
            <CardHeader className="pb-6">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-14 h-14 bg-gradient-to-br from-purple-400 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <QrCode className="w-7 h-7 text-white" />
                </div>
                <div>
                  <CardTitle className="text-3xl bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    QR Code Generator
                  </CardTitle>
                  <CardDescription className="text-base text-gray-600 mt-1">
                    Create scannable codes for instant table access
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 px-6 pb-8">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100">
                <div className="flex items-start gap-3 mb-4">
                  <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">How it works:</h3>
                    <ul className="space-y-2 text-sm text-gray-700">
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                        <span>Generate QR codes for each table in your restaurant</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                        <span>Print and place them on tables for easy guest access</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                        <span>Guests scan to instantly request service without waiting</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-end">
                <div className="flex-1 space-y-3 w-full">
                  <Label htmlFor="numTables" className="text-base font-semibold text-gray-700">
                    Number of Tables
                  </Label>
                  <Input
                    id="numTables"
                    type="number"
                    min="1"
                    max="100"
                    value={numTables}
                    onChange={(e) => setNumTables(e.target.value)}
                    placeholder="Enter number of tables"
                    className="h-14 text-lg border-2 focus:border-purple-500 rounded-xl"
                  />
                </div>
                <Button 
                  onClick={generateQRCodes} 
                  disabled={isGenerating}
                  className="h-14 px-8 text-lg font-semibold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 w-full sm:w-auto"
                >
                  {isGenerating ? (
                    <>
                      <Sparkles className="w-5 h-5 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Generate QR Codes
                    </>
                  )}
                </Button>
              </div>
              
              {baseUrl && (
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <p className="text-sm text-gray-600 mb-1 font-medium">QR codes will link to:</p>
                  <p className="font-mono text-xs sm:text-sm bg-white px-3 py-2 rounded-lg border border-gray-200 text-gray-800 break-all">
                    {baseUrl}/guest?table=X
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {qrCodes.length > 0 && (
            <>
              <div className="no-print mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Your QR Codes</h2>
                  <p className="text-gray-600">
                    Generated {qrCodes.length} QR code{qrCodes.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0 px-4 py-2 text-sm">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Ready to Print
                </Badge>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-2">
                {qrCodes.map(({ table, dataUrl }) => (
                  <Card 
                    key={table} 
                    className="card-hover border-2 border-purple-100 overflow-hidden print:break-inside-avoid print:border-2 print:border-gray-300 bg-white/95 backdrop-blur-sm"
                  >
                    <div className="h-1.5 bg-gradient-to-r from-purple-500 to-pink-500 print:hidden"></div>
                    <CardHeader className="text-center pb-4">
                      <div className="inline-flex items-center gap-2 justify-center mb-2">
                        <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl flex items-center justify-center shadow-md print:hidden">
                          <QrCode className="w-5 h-5 text-white" />
                        </div>
                        <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                          Table {table}
                        </CardTitle>
                      </div>
                      <CardDescription className="print:hidden text-base">Scan to request service</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 px-6 pb-6">
                      <div className="flex justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-6 rounded-2xl border-2 border-gray-200 shadow-inner">
                        <img 
                          src={dataUrl} 
                          alt={`QR Code for Table ${table}`} 
                          className="w-full max-w-[250px] rounded-lg"
                        />
                      </div>
                      <div className="text-center space-y-3">
                        <div className="bg-purple-50 px-4 py-2 rounded-xl border border-purple-100">
                          <p className="text-sm font-semibold text-purple-900">Scan to Call Waiter</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="no-print w-full h-11 border-2 hover:bg-purple-50 hover:border-purple-300 transition-all"
                          onClick={() => downloadQRCode(table, dataUrl)}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download PNG
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}

          {qrCodes.length === 0 && (
            <Card className="no-print border-2 border-gray-100 bg-white/90 backdrop-blur-sm">
              <CardContent className="text-center py-16">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <QrCode className="w-10 h-10 text-white" />
                </div>
                <p className="text-xl font-semibold text-gray-900 mb-2">No QR codes generated yet</p>
                <p className="text-base text-gray-500">Enter the number of tables and click generate to create QR codes</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          @page {
            margin: 1cm;
            size: A4;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
}
