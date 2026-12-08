"use client";

import { toast } from "sonner";
import { useAuthStore } from "@/lib/store";

let lastExpiryRedirectAt = 0;

export interface ApiFetchOptions extends RequestInit {
  /** Override automatic token injection when needed (e.g. login/register). */
  skipAuth?: boolean;
  /** Suppress automatic 401 logout/redirect on optional background checks. */
  suppressAuthRedirect?: boolean;
}

export interface ApiResult<T = Record<string, any>> {
  ok: boolean;
  status: number;
  data: T;
  error: string | null;
}

export function extractApiError(data: any, fallback = "Request failed"): string {
  if (!data || typeof data !== "object") return fallback;
  return data.error || data.detail || data.message || fallback;
}

/**
 * Shared client fetch wrapper that attaches the active JWT Bearer token,
 * parses JSON safely, extracts normalized error messages, and handles 401 session expiry cleanly.
 */
export async function apiFetch<T = Record<string, any>>(
  url: string,
  options: ApiFetchOptions = {}
): Promise<ApiResult<T>> {
  const { skipAuth = false, suppressAuthRedirect = false, headers: rawHeaders, ...rest } = options;
  const headers = new Headers(rawHeaders || {});
  const state = useAuthStore.getState();

  if (!skipAuth && state.token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${state.token}`);
  }
  if (rest.body && typeof rest.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { credentials: "include", ...rest, headers });
  let data: any = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 401 && !skipAuth && !suppressAuthRedirect) {
    const hadSession = Boolean(state.token || state.isAuthenticated);
    if (hadSession) {
      state.logout();
      fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
      const now = Date.now();
      if (now - lastExpiryRedirectAt > 3000) {
        lastExpiryRedirectAt = now;
        toast.error("Your session has expired. Please sign in again.");
        if (typeof window !== "undefined") {
          const currentPath = window.location.pathname;
          const isAdminPath = currentPath.startsWith("/admin");
          const isStaffPath = currentPath.startsWith("/staff");
          const loginPath = isAdminPath
            ? `/staff/login?next=${encodeURIComponent(currentPath)}`
            : isStaffPath
            ? `/staff/login?next=${encodeURIComponent(currentPath)}`
            : `/login?next=${encodeURIComponent(currentPath)}`;
          if (!currentPath.startsWith("/staff/login") && currentPath !== "/login") {
            window.location.assign(loginPath);
          }
        }
      }
    }
  }

  const error = response.ok ? null : extractApiError(data, `Request failed (${response.status})`);
  return { ok: response.ok, status: response.status, data: data as T, error };
}
