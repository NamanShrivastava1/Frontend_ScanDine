import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { QrCode, Search as SearchIcon, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";
import axios from "axios";
import api from "@/lib/api";

export default function Search() {
  const [cafes, setCafes] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchCafes = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const response = await api.get("/cafe/public-cafes", {
        skipAuthRefresh: true,
      });
      setCafes(response.data.cafes || []);
    } catch (error) {
      console.error("Failed to fetch cafes", error);
      setFetchError("Unable to load cafés right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCafes();
  }, []);

  const filteredCafes = cafes.filter((cafe) =>
    `${cafe.cafename || ""} ${cafe.address || ""}`
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <QrCode className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-semibold text-foreground">
                ScanDine
              </span>
            </Link>
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard">For Owners</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Search Section */}
      <section className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Find Cafés Near You
          </h1>
          <p className="text-lg text-muted-foreground mb-6">
            Discover local cafés and restaurants with digital menus
          </p>
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search by café name or city..."
              className="pl-10 h-12 text-lg"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Loader or Results */}
      <section className="container mx-auto px-4 pb-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <svg
              className="animate-spin h-8 w-8 mb-4 text-primary"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              ></path>
            </svg>
            <p className="text-sm">Loading cafés...</p>
          </div>
        ) : fetchError ? (
          <div className="text-center py-12 space-y-4">
            <p className="text-destructive">{fetchError}</p>
            <Button onClick={fetchCafes} variant="outline">
              Retry
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 max-w-4xl mx-auto">
            {filteredCafes.length === 0 ? (
              <p className="text-center text-muted-foreground text-lg">
                No cafés found.
              </p>
            ) : (
              filteredCafes.map((cafe) => (
                <Card
                  key={cafe._id}
                  className="border-none shadow-sm bg-card hover:shadow-md transition-shadow cursor-pointer"
                >
                  <CardContent className="p-0">
                    <div className="flex gap-4 p-4">
                      <div className="w-20 h-20 bg-muted rounded-lg flex-shrink-0 overflow-hidden">
                        {cafe.image ? (
                          <img
                            src={cafe.image}
                            alt={cafe.cafename}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                            No Logo
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <CardTitle className="text-lg">
                            {cafe.cafename}
                          </CardTitle>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            <span>Not Rated</span>
                          </div>
                        </div>
                        <div className="text-muted-foreground mb-3">
                          {cafe.description && (
                            <p className="text-sm mb-1">{cafe.description}</p>
                          )}
                          <div className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm">{cafe.address}</span>
                          </div>
                        </div>
                        <Button
                          asChild
                          size="sm"
                          className="bg-primary hover:bg-primary/90 text-primary-foreground"
                        >
                          <Link to={`/menu/${cafe._id}`}>View Menu</Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
