"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  HeartPulse,
  LayoutDashboard,
  AlertTriangle,
  Building2,
  Calendar,
  FileText,
  Droplets,
  Pill,
  BellRing,
  Settings,
  LogOut,
  User,
  Brain,
  Stethoscope,
  ClipboardList,
  Activity,
  ShieldCheck,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const menuSections = [
  {
    title: "Care & Response",
    items: [
      { icon: LayoutDashboard, label: "Overview", href: "/dashboard" },
      { icon: AlertTriangle, label: "Emergency SOS", href: "/emergency", urgent: true },
      { icon: Building2, label: "Hospitals & Beds", href: "/dashboard/hospitals" },
      { icon: Brain, label: "Symptom Checker", href: "/dashboard/symptoms" },
    ],
  },
  {
    title: "Clinical",
    items: [
      { icon: Stethoscope, label: "Specialists", href: "/dashboard/specialists" },
      { icon: Calendar, label: "Appointments", href: "/dashboard/appointments" },
      { icon: ClipboardList, label: "Prescriptions", href: "/dashboard/prescriptions" },
      { icon: FileText, label: "Medical Records", href: "/dashboard/records" },
    ],
  },
  {
    title: "Pharmacy & Blood",
    items: [
      { icon: Pill, label: "Medicines", href: "/dashboard/medicines" },
      { icon: BellRing, label: "Dose Reminders", href: "/dashboard/reminders" },
      { icon: Droplets, label: "Blood Bank", href: "/dashboard/blood-bank" },
    ],
  },
];

const bottomItems = [
  { icon: User, label: "Profile", href: "/dashboard/profile" },
  { icon: Settings, label: "Settings", href: "/dashboard/settings" },
];

export function DashboardSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isStaff = Boolean(
    mounted &&
      user &&
      user.activePortal !== "patient" &&
      ["doctor", "hospital", "admin"].includes(user.role)
  );
  const isAdmin = Boolean(
    mounted && user && user.activePortal !== "patient" && user.role === "admin"
  );

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network errors during client logout
    }
    logout();
    router.push("/login");
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-sidebar-border hidden lg:flex flex-col z-40">
      <div className="h-16 px-5 border-b border-sidebar-border flex items-center justify-between shrink-0">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <HeartPulse className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight block leading-none">
              MedEmergency
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Patient Portal
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto scrollbar-hide space-y-5">
        {menuSections.map((section) => (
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
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    )}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-red-500" />
                    )}
                    <item.icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        item.urgent
                          ? "text-red-400"
                          : isActive
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {item.urgent && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-sidebar-border space-y-2 shrink-0">
        {isStaff && (
          <Link href="/staff" className="block">
            <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-secondary border border-border text-primary text-xs font-semibold hover:bg-card transition-colors">
              <Activity className="w-3.5 h-3.5" />
              Open Medical Staff Portal
            </div>
          </Link>
        )}
        {isAdmin && (
          <Link href="/admin" className="block">
            <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-xs font-semibold hover:bg-card transition-colors">
              <ShieldCheck className="w-3.5 h-3.5" />
              Open Admin Workspace
            </div>
          </Link>
        )}

        <div className="space-y-0.5">
          {bottomItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                )}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {mounted && user && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          )}
        </div>

        {mounted && user && (
          <div className="p-2.5 rounded-xl bg-secondary/60 border border-border/70 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400 font-semibold text-xs shrink-0">
              {user.name?.charAt(0)?.toUpperCase() || "P"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold truncate">{user.name}</p>
              <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
