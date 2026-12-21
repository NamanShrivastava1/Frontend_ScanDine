import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import {
  AuthEventType,
  publishAuthEvent,
  subscribeToAuthEvents,
} from "@/lib/auth-events";

type AuthUser = Record<string, unknown>;

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  refreshCurrentUser: () => Promise<AuthUser>;
  logout: () => Promise<void>;
  clearAuth: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const refreshCurrentUser = useCallback(async () => {
    try {
      const response = await api.get("/users/me", {
        authFailureRedirect: false,
      });
      const currentUser =
        response.data?.safeUser ??
        response.data?.user ??
        response.data?.data?.safeUser ??
        response.data?.data?.user ??
        response.data;
      if (!currentUser || typeof currentUser !== "object") {
        throw new Error("The current-user response did not contain a user.");
      }

      setUser(currentUser as AuthUser);
      return currentUser as AuthUser;
    } catch (error) {
      setUser(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await api.post("/users/logout");
    setUser(null);
    publishAuthEvent("logout");
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const handleAuthEvent = (type: AuthEventType) => {
      if (type === "expired" || type === "logout") {
        setUser(null);
        setIsLoading(false);
        if (window.location.pathname !== "/signin") {
          navigate("/signin", { replace: true });
        }
        return;
      }

      void refreshCurrentUser().catch(() => {
        setUser(null);
      });
    };

    const unsubscribe = subscribeToAuthEvents(handleAuthEvent);
    void refreshCurrentUser().catch(() => {
      setUser(null);
    });

    return unsubscribe;
  }, [navigate, refreshCurrentUser]);

  const value = useMemo(
    () => ({ user, isLoading, refreshCurrentUser, logout, clearAuth }),
    [user, isLoading, refreshCurrentUser, logout, clearAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
