"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/lib/store";

export default function AuthSessionSync() {
  useEffect(() => {
    let active = true;

    const syncSession = async () => {
      const state = useAuthStore.getState();
      try {
        const headers = new Headers();
        if (state.token) {
          headers.set("Authorization", `Bearer ${state.token}`);
        }
        const res = await fetch("/api/auth/me", {
          method: "GET",
          headers,
          credentials: "include",
          cache: "no-store",
        });
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active) return;

        if (data.authenticated && data.user) {
          const nextToken = data.token || state.token || "";
          if (nextToken) {
            state.login(data.user, nextToken);
          } else {
            state.setUser(data.user);
            state.setSessionReady(true);
          }
        } else if (data.authenticated === false) {
          if (state.isAuthenticated || state.token) {
            state.logout();
          } else {
            state.setSessionReady(true);
          }
        }
      } catch {
        useAuthStore.getState().setSessionReady(true);
      } finally {
        if (active) {
          useAuthStore.getState().setSessionReady(true);
        }
      }
    };

    syncSession();

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "auth-storage") return;
      void useAuthStore.persist?.rehydrate?.();
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return null;
}
