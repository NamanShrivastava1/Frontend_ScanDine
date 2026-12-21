import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QrCode, ArrowLeft, Download, Printer, Moon, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useDarkMode } from "@/hooks/use-dark-mode";
import api from "@/lib/api";
import { useAuth } from "@/auth/AuthProvider";

interface CafeSummary {
  _id: string;
  cafename: string;
  qrCode?: string | null;
}

export default function QRCodePage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [qrCodeGenerated, setQrCodeGenerated] = useState(false);
  const { isDarkMode, toggleDarkMode } = useDarkMode();
  const [qrImage, setQrImage] = useState("");
  const [cafe, setCafe] = useState<CafeSummary | null>(null);
  const [hasMenu, setHasMenu] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      setIsLoadingData(false);
      return;
    }

    const loadCafeAndMenu = async () => {
      setIsLoadingData(true);
      try {
        const [cafeResult, menuResult] = await Promise.allSettled([
          api.get("/cafe/showCafe"),
          api.get("/menu/my-menu"),
        ]);

        if (cafeResult.status === "fulfilled" && cafeResult.value.data?.cafe) {
          const loadedCafe: CafeSummary = cafeResult.value.data.cafe;
          setCafe(loadedCafe);

          if (loadedCafe.qrCode) {
            setQrImage(loadedCafe.qrCode);
            setQrCodeGenerated(true);
          } else {
            try {
              const qrRes = await api.get("/cafe/generate-qr");
              if (qrRes.data?.qrCode) {
                setQrImage(qrRes.data.qrCode);
                setQrCodeGenerated(true);
              }
            } catch (qrErr) {
              console.error("QR Fetch Error:", qrErr);
            }
          }
        } else {
          setCafe(null);
        }

        if (menuResult.status === "fulfilled") {
          const items = menuResult.value.data?.menuItems || [];
          setHasMenu(items.length > 0);
        } else {
          setHasMenu(false);
        }
      } finally {
        setIsLoadingData(false);
      }
    };

    loadCafeAndMenu();
  }, [isAuthLoading, user]);

  const cafeSlug = (cafe?.cafename || "cafe")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const menuUrl = cafe?._id
    ? `https://scan-dine.vercel.app/menu/${cafe._id}`
    : "";

  const handleGenerateQR = async () => {
    setIsGenerating(true);
    try {
      const res = await api.get("/cafe/generate-qr");
      if (!res.data?.qrCode) {
        throw new Error("No QR code returned from server");
      }
      setQrImage(res.data.qrCode);
      setQrCodeGenerated(true);
      toast.success("QR Code generated successfully!");
    } catch (error: any) {
      console.error("Error generating QR code:", error);
      toast.error(
        error?.response?.data?.message ||
          "Failed to generate QR code. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPNG = async () => {
    setIsDownloading(true);
    try {
      if (!qrImage) {
        toast.error("QR Code not available yet!");
        return;
      }

      const link = document.createElement("a");
      link.href = qrImage;
      link.download = `${cafeSlug}-qr-code.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("QR Code downloaded as PNG successfully!");
    } catch (error) {
      console.error("Error downloading PNG:", error);
      toast.error("Failed to download QR code. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadSVG = async () => {
    setIsDownloading(true);
    try {
      if (!qrImage) {
        toast.error("QR Code not available yet!");
        return;
      }

      const svgContent = `
      <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
        <rect width="256" height="256" fill="white"/>
        <image href="${qrImage}" x="0" y="0" height="256" width="256"/>
      </svg>
    `;

      const blob = new Blob([svgContent], {
        type: "image/svg+xml;charset=utf-8",
      });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${cafeSlug}-qr-code.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);

      toast.success("QR Code downloaded as SVG successfully!");
    } catch (error) {
      console.error("Error downloading SVG:", error);
      toast.error("Failed to download QR code. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    if (!qrImage) {
      toast.error("QR Code not available yet!");
      return;
    }

    setIsPrinting(true);
    try {
      const printWindow = window.open("", "", "width=600,height=600");
      if (printWindow) {
        const doc = printWindow.document;
        doc.open();
        doc.write(`
          <html>
            <head>
              <title>QR Code</title>
              <style>
                body {
                  display: flex;
                  justify-content: center;
                  align-items: center;
                  min-height: 100vh;
                  margin: 0;
                  font-family: Arial, sans-serif;
                }
                .qr-container {
                  text-align: center;
                  page-break-inside: avoid;
                }
                .qr-code {
                  width: 300px;
                  height: 300px;
                  border: 2px solid #000;
                  padding: 12px;
                  background: #fff;
                  margin: 20px auto;
                  display: block;
                }
                h2 { margin: 10px 0; }
                p { margin: 5px 0; font-size: 14px; color: #666; }
              </style>
            </head>
            <body>
              <div class="qr-container">
                <img id="qr-print-img" class="qr-code" alt="QR Code" />
                <h2 id="qr-print-title"></h2>
                <p id="qr-print-url"></p>
                <p>Scan to view our digital menu</p>
              </div>
            </body>
          </html>
        `);
        doc.close();
        const imgEl = doc.getElementById("qr-print-img") as HTMLImageElement | null;
        const titleEl = doc.getElementById("qr-print-title");
        const urlEl = doc.getElementById("qr-print-url");
        if (imgEl) imgEl.src = qrImage;
        if (titleEl) titleEl.textContent = cafe?.cafename || "ScanDine Café";
        if (urlEl) urlEl.textContent = menuUrl;

        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }

      setTimeout(() => {
        toast.success("Print dialog opened successfully!");
        setIsPrinting(false);
      }, 500);
    } catch (error) {
      console.error("Error printing:", error);
      toast.error("Failed to open print dialog. Please try again.");
      setIsPrinting(false);
    }
  };

  if (isAuthLoading || isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading QR Code generator...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          Sign in to manage your QR Code
        </h1>
        <p className="text-muted-foreground">
          You need to be logged in as a café owner to generate or print your QR code.
        </p>
        <div className="flex gap-3">
          <Button asChild>
            <Link to="/signin">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Back Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const hasInfo = Boolean(cafe?._id);
  const hasRequiredData = hasInfo;

  if (!hasRequiredData) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-card border-b border-border">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Link to="/dashboard">
                    <ArrowLeft className="w-5 h-5" />
                  </Link>
                </Button>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <QrCode className="w-5 h-5 text-primary-foreground" />
                  </div>
                  <span className="text-xl font-semibold text-foreground">
                    QR Code Generator
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleDarkMode}
                  className="h-9 w-9 p-0 hover:bg-accent hover:text-accent-foreground"
                  aria-label={
                    isDarkMode ? "Switch to light mode" : "Switch to dark mode"
                  }
                >
                  {isDarkMode ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-4 py-16 flex items-center justify-center min-h-[calc(100vh-120px)]">
          <Card className="w-full max-w-md border-none shadow-lg bg-card/70 backdrop-blur-sm text-center">
            <CardHeader>
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <QrCode className="w-8 h-8 text-muted-foreground" />
              </div>
              <CardTitle className="text-xl font-bold text-foreground">
                Setup Required
              </CardTitle>
              <CardDescription className="text-lg">
                Please save your café information before generating a QR code.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                To generate your QR code, you need:
              </p>
              <ul className="text-sm text-muted-foreground space-y-2 text-left">
                <li className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${hasInfo ? "bg-fresh-500" : "bg-destructive"}`}
                  ></div>
                  Café information (name, address, phone number)
                </li>
                <li className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${hasMenu ? "bg-fresh-500" : "bg-amber-500"}`}
                  ></div>
                  Menu items (optional, can be added anytime)
                </li>
              </ul>
              <div className="pt-4">
                <Button
                  asChild
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  <Link to="/dashboard">Complete Setup</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <Link to="/dashboard">
                  <ArrowLeft className="w-5 h-5" />
                </Link>
              </Button>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <QrCode className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-semibold text-foreground">
                  QR Code Generator
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={toggleDarkMode}
                className="h-9 w-9 p-0 hover:bg-accent hover:text-accent-foreground"
                aria-label={
                  isDarkMode ? "Switch to light mode" : "Switch to dark mode"
                }
              >
                {isDarkMode ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              {qrCodeGenerated ? "Your QR Code" : "QR Code Generator"}
            </h1>
            <p className="text-lg text-muted-foreground">
              {qrCodeGenerated
                ? "Download and print your QR code for customers to scan"
                : "Generate your QR code to start sharing your digital menu"}
            </p>
          </div>

          {!qrCodeGenerated ? (
            <Card className="border-none shadow-lg bg-card/70 backdrop-blur-sm">
              <CardContent className="p-12 text-center">
                <div className="w-24 h-24 bg-muted/30 rounded-full flex items-center justify-center mx-auto mb-6">
                  <QrCode className="w-12 h-12 text-muted-foreground" />
                </div>

                <h2 className="text-2xl font-bold text-foreground mb-4">
                  No QR code generated yet
                </h2>

                <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                  Create your QR code to let customers access your digital menu
                  instantly. Once generated, you can download and print it for{" "}
                  {cafe?.cafename}.
                </p>

                <Button
                  onClick={handleGenerateQR}
                  disabled={isGenerating}
                  size="lg"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 h-12 transition-colors duration-300 hover:brightness-110"
                >
                  {isGenerating ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-3" />
                      Generating QR Code...
                    </>
                  ) : (
                    <>
                      <QrCode className="w-5 h-5 mr-3" />
                      Generate QR Code
                    </>
                  )}
                </Button>

                <div className="mt-8 p-4 bg-accent/20 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    <strong>"One scan is all it takes to get your café orders flowing!"</strong>
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-none shadow-lg bg-card/70 backdrop-blur-sm mb-8">
              <CardContent className="p-8">
                <div className="flex justify-center mb-6">
                  <div className="p-8 bg-sage rounded-2xl shadow-lg">
                    <div className="w-64 h-64 bg-white rounded-lg flex items-center justify-center">
                      {qrImage ? (
                        <img
                          src={qrImage}
                          alt={`QR Code for ${cafe?.cafename}`}
                          className="w-56 h-56 rounded bg-white p-1"
                        />
                      ) : (
                        <span className="text-muted-foreground animate-pulse">
                          Loading...
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-center mb-6 space-y-2">
                  <h2 className="text-xl font-semibold text-foreground">
                    {cafe?.cafename}
                  </h2>
                  {menuUrl && (
                    <p className="text-xs text-muted-foreground font-mono bg-muted/40 px-3 py-1.5 rounded-md inline-block break-all">
                      {menuUrl}
                    </p>
                  )}
                  {!hasMenu && (
                    <p className="text-xs text-amber-600">
                      Tip: Your menu is currently empty. Add items in the Dashboard so customers see your dishes when they scan.
                    </p>
                  )}
                </div>

                <div className="flex gap-3 mb-4">
                  <Button
                    onClick={handleDownloadPNG}
                    disabled={isDownloading}
                    variant="outline"
                    className="flex-1 h-12 transition-colors duration-300 hover:brightness-110"
                  >
                    {isDownloading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                        Downloading...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 mr-2" />
                        Download PNG
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={handleDownloadSVG}
                    disabled={isDownloading}
                    variant="outline"
                    className="flex-1 h-12 transition-colors duration-300 hover:brightness-110"
                  >
                    {isDownloading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                        Downloading...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 mr-2" />
                        Download SVG
                      </>
                    )}
                  </Button>
                </div>

                <Button
                  onClick={handlePrint}
                  disabled={isPrinting}
                  className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground transition-colors duration-300 hover:brightness-110"
                >
                  {isPrinting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Opening Print...
                    </>
                  ) : (
                    <>
                      <Printer className="w-4 h-4 mr-2" />
                      Print QR Code
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card className="border-none shadow-sm bg-card/50">
            <CardHeader>
              <CardTitle className="text-lg">How to use your QR Code</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 bg-primary rounded-full flex-shrink-0 mt-0.5"></span>
                  Print this QR code and place it on tables, at the entrance, or
                  any visible spot in your café
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 bg-coral rounded-full flex-shrink-0 mt-0.5"></span>
                  Customers can scan with their smartphones to access your
                  digital menu
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 bg-sage rounded-full flex-shrink-0 mt-0.5"></span>
                  No app downloads required for customers - works with any
                  camera app
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 bg-food-500 rounded-full flex-shrink-0 mt-0.5"></span>
                  Update your menu anytime - QR code always points to the latest
                  version
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
