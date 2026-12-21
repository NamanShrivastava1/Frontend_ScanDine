import {
  AxiosAdapter,
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

let api: typeof import("./api").default;
let originalAdapter: AxiosAdapter;

function respond(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown = {},
): AxiosResponse {
  const response: AxiosResponse = {
    data,
    status,
    statusText: status === 200 ? "OK" : "Unauthorized",
    headers: {},
    config,
  };

  if (status >= 400) {
    throw new AxiosError(
      "Request failed",
      "ERR_BAD_REQUEST",
      config,
      undefined,
      response,
    );
  }

  return response;
}

beforeAll(async () => {
  ({ default: api } = await import("./api"));
  originalAdapter = api.defaults.adapter as AxiosAdapter;
});

afterEach(() => {
  api.defaults.adapter = originalAdapter;
});

describe("cookie authentication API client", () => {
  it("refreshes and retries a protected 401 once with credentials", async () => {
    const calls: string[] = [];
    const requestConfigs: InternalAxiosRequestConfig[] = [];
    let protectedCalls = 0;
    api.defaults.adapter = (async (config) => {
      calls.push(config.url || "");
      requestConfigs.push(config);
      if (config.url === "/menu/private") {
        protectedCalls += 1;
        return respond(config, protectedCalls === 1 ? 401 : 200);
      }
      if (config.url === "/users/me") return respond(config, 401);
      if (config.url === "/users/refresh") return respond(config, 200);
      throw new Error(`Unexpected request: ${config.url}`);
    }) as AxiosAdapter;

    await api.get("/menu/private");

    expect(calls).toEqual([
      "/menu/private",
      "/users/me",
      "/users/refresh",
      "/menu/private",
    ]);
    expect(api.defaults.withCredentials).toBe(true);
    expect(api.defaults.baseURL).toBe("/api/v1");
    expect(protectedCalls).toBe(2);
    expect(requestConfigs.every((config) => config.withCredentials)).toBe(true);
    expect(
      requestConfigs.every(
        (config) => config.headers.get("Authorization") === undefined,
      ),
    ).toBe(true);
  });

  it("deduplicates refreshes for concurrent protected requests", async () => {
    let refreshCalls = 0;
    const protectedCalls = new Map<string, number>();
    api.defaults.adapter = (async (config) => {
      if (config.url?.startsWith("/menu/")) {
        const requestCount = (protectedCalls.get(config.url) || 0) + 1;
        protectedCalls.set(config.url, requestCount);
        return respond(config, requestCount === 1 ? 401 : 200);
      }
      if (config.url === "/users/me") return respond(config, 401);
      if (config.url === "/users/refresh") {
        refreshCalls += 1;
        return respond(config, 200);
      }
      throw new Error(`Unexpected request: ${config.url}`);
    }) as AxiosAdapter;

    await Promise.all([api.get("/menu/first"), api.get("/menu/second")]);

    expect(refreshCalls).toBe(1);
    expect(protectedCalls.get("/menu/first")).toBe(2);
    expect(protectedCalls.get("/menu/second")).toBe(2);
  });

  it("does not refresh login failures or recursively retry a refresh failure", async () => {
    const calls: string[] = [];
    api.defaults.adapter = (async (config) => {
      calls.push(config.url || "");
      return respond(config, 401);
    }) as AxiosAdapter;

    await expect(api.post("/users/login", {})).rejects.toMatchObject({
      response: { status: 401 },
    });
    await expect(api.post("/users/register", {})).rejects.toMatchObject({
      response: { status: 401 },
    });
    await expect(
      api.post("/users/verify-otp", { userId: "user-1", otp: "123456" }),
    ).rejects.toMatchObject({ response: { status: 401 } });
    await expect(api.post("/users/refresh")).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(calls).toEqual([
      "/users/login",
      "/users/register",
      "/users/verify-otp",
      "/users/refresh",
    ]);
  });

  it("does not retry a protected request more than once", async () => {
    let protectedCalls = 0;
    let refreshCalls = 0;
    api.defaults.adapter = (async (config) => {
      if (config.url === "/menu/private") {
        protectedCalls += 1;
        return respond(config, 401);
      }
      if (config.url === "/users/me") return respond(config, 401);
      if (config.url === "/users/refresh") {
        refreshCalls += 1;
        return respond(config, 200);
      }
      throw new Error(`Unexpected request: ${config.url}`);
    }) as AxiosAdapter;

    await expect(api.get("/menu/private")).rejects.toMatchObject({
      response: { status: 401 },
    });

    expect(protectedCalls).toBe(2);
    expect(refreshCalls).toBe(1);
  });

  it("refreshes before retrying logout when the access cookie has expired", async () => {
    const calls: string[] = [];
    let logoutCalls = 0;
    api.defaults.adapter = (async (config) => {
      calls.push(config.url || "");
      if (config.url === "/users/logout") {
        logoutCalls += 1;
        return respond(config, logoutCalls === 1 ? 401 : 200);
      }
      if (config.url === "/users/me") return respond(config, 401);
      if (config.url === "/users/refresh") return respond(config, 200);
      throw new Error(`Unexpected request: ${config.url}`);
    }) as AxiosAdapter;

    await api.post("/users/logout");

    expect(calls).toEqual([
      "/users/logout",
      "/users/me",
      "/users/refresh",
      "/users/logout",
    ]);
  });

  it("preserves FormData payload and clears JSON/manual multipart Content-Type", async () => {
    let capturedContentType: unknown = "unset";
    let capturedData: unknown = null;
    api.defaults.adapter = (async (config) => {
      capturedContentType = config.headers?.get("Content-Type");
      capturedData = config.data;
      return respond(config, 200);
    }) as AxiosAdapter;

    const formData = new FormData();
    formData.append("image", new Blob(["abc"], { type: "image/png" }), "test.png");

    await api.post("/cafe/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    expect(capturedData).toBeInstanceOf(FormData);
    expect(capturedContentType).not.toBe("application/json");
    expect(capturedContentType).not.toBe("multipart/form-data");
  });
});
