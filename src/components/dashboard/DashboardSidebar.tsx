"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Heart,
  LayoutDashboard,
  AlertTriangle,
  Building2,
  Calendar,
  FileText,
  Droplets,
  Pill,
  Settings,
  LogOut,
  User,
  Brain,
  Stethoscope,
  ClipboardList,
  Activity,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: AlertTriangle, label: "Emergency SOS", href: "/emergency" },
  { icon: Building2, label: "Hospitals & Beds", href: "/dashboard/hospitals" },
  { icon: Stethoscope, label: "Specialists", href: "/dashboard/specialists" },
  { icon: Calendar, label: "Appointments", href: "/dashboard/appointments" },
  { icon: FileText, label: "Medical Records", href: "/dashboard/records" },
  { icon: ClipboardList, label: "Prescriptions", href: "/dashboard/prescriptions" },
  { icon: Pill, label: "Medicines", href: "/dashboard/medicines" },
  { icon: Droplets, label: "Blood Bank", href: "/dashboard/blood-bank" },
  { icon: Pill, label: "Medicine Reminders", href: "/dashboard/reminders" },
  { icon: Brain, label: "Symptom Checker", href: "/dashboard/symptoms" },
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
  const visibleMenuItems = menuItems;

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
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col z-40">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-red-700 rounded-xl flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" fill="currentColor" />
          </div>
          <div>
            <span className="text-lg font-bold block leading-tight">
              Med<span className="text-red-500">Emergency</span>
            </span>
            <span className="text-[10px] uppercase tracking-wider text-red-400 font-semibold">
              Patient Portal
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 overflow-y-auto scrollbar-hide">
        <div className="space-y-1">
          {visibleMenuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors",
                    isActive
                      ? "bg-red-500/10 text-red-400"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{item.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="activeIndicator"
                      className="ml-auto w-1.5 h-1.5 rounded-full bg-red-500"
                    />
                  )}
                </motion.div>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="p-3 border-t border-sidebar-border">
        {isStaff && (
          <Link href="/staff" className="block mb-2">
            <div className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold hover:bg-emerald-500/20 transition-colors">
              <Activity className="w-4 h-4" />
              Open Medical Staff Portal
            </div>
          </Link>
        )}
        <div className="space-y-1 mb-3">
          {bottomItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors",
                    isActive
                      ? "bg-red-500/10 text-red-400"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{item.label}</span>
                </motion.div>
              </Link>
            );
          })}
        </div>

        <motion.button
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm font-medium">Logout</span>
        </motion.button>

        {user && (
          <div className="mt-4 p-3 rounded-xl bg-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-semibold">
                {user.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}