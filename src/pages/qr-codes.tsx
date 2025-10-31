
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Download, Printer, QrCode } from "lucide-react";
import { useRouter } from "next/router";
import QRCodeLib from "qrcode";

export default function QRCodesPage() {
  const router = useRouter();
  const [numTables, setNumTables] = useState("10");
  const [qrCodes, setQrCodes] = useState<{ table: number; dataUrl: string }[]>([]);
  const [baseUrl, setBaseUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const generateQRCodes = async () => {
    const count = parseInt(numTables) || 10;
    const codes: { table: number; dataUrl: string }[] = [];

    for (let i = 1; i <= count; i++) {
      const url = `${baseUrl}/guest?table=${i}`;
      try {
        const dataUrl = await QRCodeLib.toDataURL(url, {
          width: 300,
          margin: 2,
          color: {
            dark: "#000000",
            light: "#FFFFFF",
          },
        });
        codes.push({ table: i, dataUrl });
      } catch (error) {
        console.error("Error generating QR code:", error);
      }
    }

    setQrCodes(codes);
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
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      <div className="container mx-auto px-4 py-8">
        <div className="no-print mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.push("/")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
          {qrCodes.length > 0 && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={downloadAllQRCodes}>
                <Download className="w-4 h-4 mr-2" />
                Download All
              </Button>
              <Button onClick={printQRCodes}>
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
            </div>
          )}
        </div>

        <div className="max-w-6xl mx-auto">
          <Card className="no-print mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="w-6 h-6" />
                QR Code Generator
              </CardTitle>
              <CardDescription>
                Generate QR codes for your restaurant tables. Guests can scan these to instantly request service.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 items-end">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="numTables">Number of Tables</Label>
                  <Input
                    id="numTables"
                    type="number"
                    min="1"
                    max="100"
                    value={numTables}
                    onChange={(e) => setNumTables(e.target.value)}
                    placeholder="Enter number of tables"
                  />
                </div>
                <Button onClick={generateQRCodes} size="lg">
                  Generate QR Codes
                </Button>
              </div>
              {baseUrl && (
                <p className="text-sm text-gray-600">
                  QR codes will link to: <span className="font-mono bg-gray-100 px-2 py-1 rounded">{baseUrl}/guest?table=X</span>
                </p>
              )}
            </CardContent>
          </Card>

          {qrCodes.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 print:grid-cols-2">
              {qrCodes.map(({ table, dataUrl }) => (
                <Card key={table} className="print:break-inside-avoid print:border-2 print:border-gray-300">
                  <CardHeader className="text-center pb-4">
                    <CardTitle className="text-2xl">Table {table}</CardTitle>
                    <CardDescription className="print:hidden">Scan to request service</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-center bg-white p-4 rounded-lg">
                      <img src={dataUrl} alt={`QR Code for Table ${table}`} className="w-full max-w-[250px]" />
                    </div>
                    <div className="text-center space-y-2">
                      <p className="text-sm font-medium">Scan to Call Waiter</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="no-print w-full"
                        onClick={() => downloadQRCode(table, dataUrl)}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {qrCodes.length === 0 && (
            <Card className="no-print">
              <CardContent className="text-center py-12">
                <QrCode className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <p className="text-gray-600 mb-2">No QR codes generated yet</p>
                <p className="text-sm text-gray-500">Enter the number of tables and click generate to create QR codes</p>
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
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
        }
      `}</style>
    </div>
  );
}
