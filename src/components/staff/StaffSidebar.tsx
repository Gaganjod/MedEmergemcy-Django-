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
  ShieldCheck,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const staffSections = [
  {
    title: "Dispatch & Triage",
    items: [
      { icon: LayoutDashboard, label: "Command Center", href: "/staff" },
      { icon: Ambulance, label: "Ambulance & ER", href: "/staff/emergencies" },
      { icon: CalendarCheck, label: "Appointments", href: "/staff/appointments" },
    ],
  },
  {
    title: "Hospital Resources",
    items: [
      { icon: BedDouble, label: "Beds & Wards", href: "/staff/beds" },
      { icon: Pill, label: "Medicines & Rx", href: "/staff/medicines" },
      { icon: Droplets, label: "Blood Bank", href: "/staff/blood-bank" },
    ],
  },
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
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-sidebar-border hidden lg:flex flex-col z-40">
      <div className="h-16 px-5 border-b border-sidebar-border flex items-center shrink-0">
        <Link href="/staff" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <Stethoscope className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight block leading-none">
              MedStaff
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
              Hospital Command
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-hide space-y-5">
        {staffSections.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground/75">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors relative",
                      isActive
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-emerald-500" />
                    )}
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-sidebar-border space-y-1.5 shrink-0">
        {user?.role === "admin" && (
          <Link
            href="/admin"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-primary bg-secondary border border-border hover:bg-card transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Open Admin Workspace</span>
          </Link>
        )}
        <Link
          href="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Public Portal Home</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Staff Sign Out</span>
        </button>

        {user && (
          <div className="mt-2 p-2.5 rounded-xl bg-emerald-500/[0.07] border border-emerald-500/20 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 font-semibold text-xs shrink-0">
              {user.name?.charAt(0)?.toUpperCase() || "S"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate">{user.name}</p>
              <p className="font-mono text-[10px] uppercase text-emerald-400 truncate">
                {user.role}
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
