"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuthStore } from "@/lib/store";
import { performLogout } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
  ShieldCheck,
  LogOut,
  Ambulance,
  CalendarCheck,
  BedDouble,
  LayoutDashboard,
  Pill,
  Droplets,
  Menu,
  X,
  Stethoscope,
} from "lucide-react";

const staffMenuItems = [
  { icon: LayoutDashboard, label: "Command Center", href: "/staff" },
  { icon: Ambulance, label: "Ambulance & ER Dispatch", href: "/staff/emergencies" },
  { icon: CalendarCheck, label: "Appointment Approvals", href: "/staff/appointments" },
  { icon: BedDouble, label: "Hospital Beds & Wards", href: "/staff/beds" },
  { icon: Pill, label: "Medicines & Rx", href: "/staff/medicines" },
  { icon: Droplets, label: "Blood Bank & Donors", href: "/staff/blood-bank" },
];

export function StaffHeader() {
  const { user } = useAuthStore();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setShowMobileMenu(false);
  }, [pathname]);

  const handleSignOut = () => {
    setShowMobileMenu(false);
    return performLogout({
      redirectTo: "/staff/login",
      toastMessage: "Signed out of Medical Staff Portal",
    });
  };

  return (
    <>
      <header className="h-16 bg-background/85 backdrop-blur-xl border-b border-border sticky top-0 z-30">
        <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setShowMobileMenu((prev) => !prev)}
              aria-label={showMobileMenu ? "Close staff menu" : "Open staff menu"}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-accent transition-colors cursor-pointer shrink-0"
            >
              {showMobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Medical Staff Portal</span>
              <span className="sm:hidden">Staff</span>
            </span>

            <span className="hidden md:inline text-xs text-muted-foreground truncate">
              Duty Officer: <strong className="text-foreground">{user?.name || "Staff"}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary border border-border font-mono text-[11px] text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE • 5s
            </span>
            {user?.role === "admin" && (
              <Link href="/admin" className="hidden md:inline-flex">
                <Button size="sm" variant="secondary" className="h-9 rounded-lg gap-1.5 text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  Admin Workspace
                </Button>
              </Link>
            )}
            <ThemeToggle />
            <Button
              size="sm"
              variant="outline"
              onClick={handleSignOut}
              className="h-9 rounded-lg gap-1.5 border-border hover:border-red-500/30 hover:text-red-400"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs"
            onClick={() => setShowMobileMenu(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 h-full bg-sidebar border-r border-sidebar-border flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-4 border-b border-sidebar-border">
                <Link href="/staff" className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white">
                    <Stethoscope className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-sm">
                    Med<span className="text-emerald-400">Staff</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setShowMobileMenu(false)}
                  aria-label="Close staff menu"
                  className="p-2 rounded-lg hover:bg-accent"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-3 space-y-1">
                {staffMenuItems.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                        active
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                      )}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-sidebar-border space-y-2">
                {user?.role === "admin" && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-primary bg-secondary border border-border"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Open Admin Workspace</span>
                  </Link>
                )}
                {user && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/20 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-md bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 font-semibold text-xs shrink-0">
                      {user.name?.charAt(0)?.toUpperCase() || "S"}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{user.name}</p>
                      <p className="font-mono text-[10px] uppercase text-emerald-400 truncate">
                        {user.role}
                      </p>
                    </div>
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSignOut}
                  className="w-full rounded-lg gap-2 border-red-500/30 text-red-400"
                >
                  <LogOut className="w-4 h-4" />
                  Staff Sign Out
                </Button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
