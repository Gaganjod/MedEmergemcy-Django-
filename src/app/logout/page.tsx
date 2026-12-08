"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, LogOut, ShieldCheck, Stethoscope, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { performLogout } from "@/lib/auth";

export default function LogoutPage() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    performLogout({ redirectTo: null, toastMessage: "Signed out of MedEmergency" }).finally(() => {
      if (active) setDone(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="clinical-surface p-8 max-w-md w-full text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-secondary border border-border flex items-center justify-center mx-auto">
          {done ? <LogOut className="w-5 h-5 text-primary" /> : <Loader2 className="w-5 h-5 animate-spin text-primary" />}
        </div>
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight">
            {done ? "Signed out cleanly" : "Signing out..."}
          </h1>
          <p className="text-sm text-muted-foreground">
            {done
              ? "Your portal session and cookies have been cleared. Choose a workspace to sign back in."
              : "Ending your active session and clearing authentication cookies."}
          </p>
        </div>

        <div className="grid gap-2.5 pt-2">
          <Link href="/login">
            <Button variant="outline" className="w-full h-10 rounded-lg gap-2">
              <User className="w-4 h-4" />
              Patient Portal Login
            </Button>
          </Link>
          <Link href="/staff/login">
            <Button variant="outline" className="w-full h-10 rounded-lg gap-2">
              <Stethoscope className="w-4 h-4" />
              Medical Staff &amp; Admin Login
            </Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" className="w-full h-10 rounded-lg gap-2 text-muted-foreground">
              <ShieldCheck className="w-4 h-4" />
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
