"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldAlert, Loader2, Stethoscope } from "lucide-react";
import { StaffSidebar } from "@/components/staff/StaffSidebar";
import { StaffHeader } from "@/components/staff/StaffHeader";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";

const STAFF_ROLES = ["doctor", "hospital", "admin"];

export default function StaffPortalLayout({ children }) {
  const { user, isAuthenticated, token } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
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
        <div className="glass-card p-8 max-w-md w-full text-center border border-emerald-500/20">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Medical Staff Portal Only</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {isAuthenticated && user
              ? `Signed in as ${user.name} (${user.role}). Only authorized medical staff can access dispatch and approvals.`
              : "Please sign in with medical staff credentials to access ambulance dispatch, triage, and appointment approvals."}
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/staff/login">
              <Button className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white gap-2">
                <Stethoscope className="w-4 h-4" />
                Sign In to Medical Staff Portal
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full rounded-xl">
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
      <div className="lg:ml-64">
        <StaffHeader />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
