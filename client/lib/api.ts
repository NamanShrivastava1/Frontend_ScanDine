import axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";
import { publishAuthEvent } from "@/lib/auth-events";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    _authRetry?: boolean;
    authFailureRedirect?: boolean;
  }
}

const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    if (config.headers && typeof config.headers.delete === "function") {
      config.headers.delete("Content-Type");
    } else if (config.headers) {
      delete (config.headers as Record<string, unknown>)["Content-Type"];
    }
  }
  return config;
});

let refreshInFlight: Promise<void> | null = null;

const authEndpoints = [
  "/users/login",
  "/users/register",
  "/users/verify-otp",
  "/users/refresh",
  "/users/forget-password",
  "/users/reset-password",
  "/users/resend-otp",
];

function requestPath(config: AxiosRequestConfig | InternalAxiosRequestConfig) {
  return (config.url || "").split("?")[0].replace(/\/+$/, "").toLowerCase();
}

function shouldSkipAuthRefresh(
  config: AxiosRequestConfig | InternalAxiosRequestConfig,
) {
  const path = requestPath(config);
  return (
    config.skipAuthRefresh === true ||
    authEndpoints.some((endpoint) => path.endsWith(endpoint))
  );
}

async function refreshSession() {
  const refreshWithCurrentCookies = async () => {
    try {
      await api.get("/users/me", { skipAuthRefresh: true });
      return;
    } catch (error) {
      if (!axios.isAxiosError(error) || error.response?.status !== 401) {
        throw error;
      }
    }

    await api.post("/users/refresh", undefined, { skipAuthRefresh: true });
    publishAuthEvent("refreshed");
  };

  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    await navigator.locks.request(
      "scandine-cookie-session-refresh",
      refreshWithCurrentCookies,
    );
    return;
  }

  await refreshWithCurrentCookies();
}

function getSharedRefresh() {
  if (!refreshInFlight) {
    refreshInFlight = refreshSession().finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config;
    if (
      error.response?.status !== 401 ||
      !config ||
      shouldSkipAuthRefresh(config)
    ) {
      return Promise.reject(error);
    }

    if (config._authRetry) {
      if (config.authFailureRedirect !== false) {
        publishAuthEvent("expired");
      }
      return Promise.reject(error);
    }

    try {
      await getSharedRefresh();
    } catch (refreshError) {
      if (config.authFailureRedirect !== false) {
        publishAuthEvent("expired");
      }
      return Promise.reject(refreshError);
    }

    config._authRetry = true;
    return api.request(config);
  },
);

export default api;
