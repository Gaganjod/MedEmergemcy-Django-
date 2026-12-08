"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuthStore } from "@/lib/store";
import { ShieldCheck, LogOut, Ambulance, CalendarCheck, BedDouble, LayoutDashboard, Pill, Droplets } from "lucide-react";
import { toast } from "sonner";

export function StaffHeader() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore offline logout
    }
    logout();
    toast.success("Signed out of Medical Staff Portal");
    router.push("/staff/login");
  };

  return (
    <header className="h-16 bg-background/85 backdrop-blur-xl border-b border-emerald-500/20 sticky top-0 z-30">
      <div className="h-full px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Medical Staff Portal
          </span>
          <span className="hidden md:inline text-sm text-muted-foreground">
            Duty Officer: <strong className="text-foreground">{user?.name || "Staff"}</strong>
          </span>
        </div>

        <div className="flex lg:hidden items-center gap-1 overflow-x-auto">
          <Link href="/staff" className="p-2 rounded-lg hover:bg-white/5" title="Command Center">
            <LayoutDashboard className="w-4 h-4" />
          </Link>
          <Link href="/staff/emergencies" className="p-2 rounded-lg hover:bg-white/5" title="ER Dispatch">
            <Ambulance className="w-4 h-4" />
          </Link>
          <Link href="/staff/appointments" className="p-2 rounded-lg hover:bg-white/5" title="Appointments">
            <CalendarCheck className="w-4 h-4" />
          </Link>
          <Link href="/staff/beds" className="p-2 rounded-lg hover:bg-white/5" title="Beds">
            <BedDouble className="w-4 h-4" />
          </Link>
          <Link href="/staff/medicines" className="p-2 rounded-lg hover:bg-white/5" title="Medicines">
            <Pill className="w-4 h-4" />
          </Link>
          <Link href="/staff/blood-bank" className="p-2 rounded-lg hover:bg-white/5" title="Blood Bank">
            <Droplets className="w-4 h-4" />
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Button
            size="sm"
            variant="outline"
            onClick={handleSignOut}
            className="rounded-xl gap-1.5 border-red-500/30 text-red-400 hover:bg-red-500/10"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
