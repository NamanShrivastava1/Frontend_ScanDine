import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, QrCode, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-background to-accent">
      <header className="container mx-auto px-4 py-6">
        <nav className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              <Link to="/">
                <ArrowLeft className="w-5 h-5" />
              </Link>
            </Button>
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <QrCode className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-semibold text-foreground">
                ScanDine
              </span>
            </Link>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/search"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Find Cafés
            </Link>
            <Link
              to="/dashboard"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              For Owners
            </Link>
          </div>
        </nav>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-3xl">
        <Card className="border-none shadow-lg bg-card/80 backdrop-blur-sm">
          <CardHeader className="text-center space-y-3">
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6 text-primary" />
            </div>
            <CardTitle className="text-3xl font-bold">Privacy Policy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6 text-muted-foreground leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">
                1. Information We Collect
              </h2>
              <p>
                For café owners, ScanDine collects account details (name, email,
                mobile number) and the café & menu information you choose to
                publish. Customers browsing public menus do not need an account.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">
                2. How We Use Information
              </h2>
              <p>
                Your information is used solely to authenticate your account,
                send verification and password-reset emails, display your café
                and menu to customers, and generate your QR code.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">
                3. Cookies & Security
              </h2>
              <p>
                ScanDine uses secure HTTP-only cookies to keep your owner
                session authenticated. Passwords are hashed before storage.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">
                4. Account Deletion
              </h2>
              <p>
                You may permanently delete your account, café profile, and menu
                items at any time from the Profile tab in your Dashboard.
              </p>
            </section>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
