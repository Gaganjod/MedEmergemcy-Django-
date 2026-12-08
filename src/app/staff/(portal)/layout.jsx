"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldAlert, Loader2, Stethoscope, LogOut } from "lucide-react";
import { StaffSidebar } from "@/components/staff/StaffSidebar";
import { StaffHeader } from "@/components/staff/StaffHeader";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { performLogout } from "@/lib/auth";

const STAFF_ROLES = ["doctor", "hospital", "admin"];

export default function StaffPortalLayout({ children }) {
  const { user, isAuthenticated, token, sessionReady } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || (!token && !sessionReady)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
      </div>
    );
  }

  const isStaff = Boolean(
    isAuthenticated &&
      token &&
      user &&
      user.activePortal !== "patient" &&
      STAFF_ROLES.includes(user.role)
  );

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="glass-card p-8 max-w-md w-full text-center border-emerald-500/20">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">
            Medical Staff Portal Only
          </h1>
          <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
            {isAuthenticated && user
              ? `Signed in as ${user.name} (${user.role}). Only authorized medical staff can access dispatch and approvals.`
              : "Please sign in with medical staff credentials to access ambulance dispatch, triage, and appointment approvals."}
          </p>
          <div className="flex flex-col gap-2.5">
            <Link href="/staff/login">
              <Button className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white gap-2 font-semibold">
                <Stethoscope className="w-4 h-4" />
                Sign In to Medical Staff Portal
              </Button>
            </Link>
            {isAuthenticated && user && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  performLogout({
                    redirectTo: "/staff/login",
                    toastMessage: "Signed out cleanly. Sign in with staff credentials.",
                  })
                }
                className="w-full h-11 rounded-xl gap-2 text-red-700 dark:text-red-400"
              >
                <LogOut className="w-4 h-4" />
                Sign Out &amp; Switch Account
              </Button>
            )}
            <Link href="/dashboard">
              <Button variant="outline" className="w-full h-11 rounded-xl">
                Go to Patient Portal
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <StaffSidebar />
      <div className="lg:pl-64">
        <StaffHeader />
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
