"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Stethoscope,
  LayoutDashboard,
  Ambulance,
  CalendarCheck,
  BedDouble,
  Pill,
  Droplets,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const staffMenuItems = [
  { icon: LayoutDashboard, label: "Command Center", href: "/staff" },
  { icon: Ambulance, label: "Ambulance & ER Dispatch", href: "/staff/emergencies" },
  { icon: CalendarCheck, label: "Appointment Approvals", href: "/staff/appointments" },
  { icon: BedDouble, label: "Hospital Beds & Wards", href: "/staff/beds" },
  { icon: Pill, label: "Medicines & Rx", href: "/staff/medicines" },
  { icon: Droplets, label: "Blood Bank & Donors", href: "/staff/blood-bank" },
];

export function StaffSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore offline logout
    }
    logout();
    router.push("/staff/login");
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-emerald-500/20 hidden lg:flex flex-col z-40">
      <div className="p-6 border-b border-border/60">
        <Link href="/staff" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-700 rounded-xl flex items-center justify-center text-white">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-bold block leading-tight">
              Med<span className="text-emerald-400">Staff</span>
            </span>
            <span className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
              Hospital Command
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-hide">
        <div className="space-y-1">
          {staffMenuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors",
                    isActive
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="p-3 border-t border-border/60 space-y-2">
        <Link href="/">
          <div className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors">
            <ExternalLink className="w-4 h-4" />
            <span>Public Portal Home</span>
          </div>
        </Link>

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm font-medium">Staff Sign Out</span>
        </button>

        {user && (
          <div className="mt-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-sm font-semibold truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] uppercase font-semibold">
              {user.role}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
