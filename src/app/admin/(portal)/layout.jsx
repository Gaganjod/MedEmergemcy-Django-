"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldAlert, Loader2, LogOut } from "lucide-react";
import { AdminSidebar, AdminHeader } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { performLogout } from "@/lib/auth";

export default function AdminPortalLayout({ children }) {
  const { user, isAuthenticated, token, sessionReady } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || (!token && !sessionReady)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
      </div>
    );
  }

  const isAdmin = Boolean(
    isAuthenticated &&
      token &&
      user &&
      user.activePortal !== "patient" &&
      user.role === "admin"
  );

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="clinical-surface p-8 max-w-md w-full text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-secondary border border-border text-red-700 dark:text-red-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight mb-2">
              System Administrator Access Only
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isAuthenticated && user
                ? `Signed in as ${user.name} (${user.role}). Administrator privileges are required to open /admin.`
                : "Sign in with administrator credentials to access user governance, fleet oversight, and audit logs."}
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <Link href="/staff/login?next=/admin">
              <Button className="w-full h-11 rounded-lg font-semibold">
                Sign In as Administrator
              </Button>
            </Link>
            {isAuthenticated && user && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  performLogout({
                    redirectTo: "/staff/login?next=/admin",
                    toastMessage: "Signed out cleanly. Sign in with administrator credentials.",
                  })
                }
                className="w-full h-11 rounded-lg gap-2 text-red-700 dark:text-red-400"
              >
                <LogOut className="w-4 h-4" />
                Sign Out &amp; Switch Account
              </Button>
            )}
            <Link href="/">
              <Button variant="outline" className="w-full h-11 rounded-lg">
                Return Home
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AdminSidebar />
      <div className="lg:pl-64">
        <AdminHeader />
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
