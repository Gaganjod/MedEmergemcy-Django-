"use client";

import { toast } from "sonner";
import { useAuthStore } from "@/lib/store";
import type { UserProfile } from "@/lib/types";

export const STAFF_ROLES = ["doctor", "hospital", "admin"] as const;

export function isStaffSession(user: Partial<UserProfile> | null | undefined): boolean {
  if (!user || user.activePortal === "patient") return false;
  return STAFF_ROLES.includes((user.role || "") as (typeof STAFF_ROLES)[number]);
}

export function isAdminSession(user: Partial<UserProfile> | null | undefined): boolean {
  if (!user || user.activePortal === "patient") return false;
  return user.role === "admin";
}

export function getDefaultPortalPath(user: Partial<UserProfile> | null | undefined): string {
  if (!user) return "/login";
  if (user.activePortal === "patient") return "/dashboard";
  if (user.role === "admin") return "/admin";
  if (user.role === "doctor" || user.role === "hospital") return "/staff";
  return "/dashboard";
}

export interface PerformLogoutOptions {
  redirectTo?: string | null;
  toastMessage?: string | null;
}

/**
 * Cleanly terminate backend session, expire HttpOnly cookies, clear client state,
 * and reset router cache via full navigation to avoid stale middleware state.
 */
export async function performLogout(options: PerformLogoutOptions = {}): Promise<void> {
  const {
    redirectTo = "/login",
    toastMessage = "Signed out cleanly",
  } = options;

  const { token, logout } = useAuthStore.getState();

  try {
    const headers = new Headers();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    await fetch("/api/auth/logout", {
      method: "POST",
      headers,
      credentials: "include",
    });
  } catch {
    // Proceed with local session teardown even when offline
  }

  logout();

  if (toastMessage) {
    toast.success(toastMessage);
  }

  if (typeof window !== "undefined" && redirectTo) {
    window.location.assign(redirectTo);
  }
}
