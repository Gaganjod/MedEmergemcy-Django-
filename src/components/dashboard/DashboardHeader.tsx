"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertTriangle,
  Bell,
  Brain,
  Building2,
  Calendar,
  ClipboardList,
  Droplets,
  FileText,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Pill,
  Search,
  Settings,
  Stethoscope,
  User,
  X,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/ThemeToggle";
import type { Appointment, Emergency, PortalNotification, Reminder } from "@/lib/types";
import { toast } from "sonner";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard", keywords: "home overview vitals" },
  { icon: AlertTriangle, label: "Emergency SOS", href: "/emergency", keywords: "sos ambulance help panic" },
  { icon: Building2, label: "Hospitals & Beds", href: "/dashboard/hospitals", keywords: "beds ward icu nearby map" },
  { icon: Stethoscope, label: "Specialists", href: "/dashboard/specialists", keywords: "doctors opd consultation" },
  { icon: Calendar, label: "Appointments", href: "/dashboard/appointments", keywords: "schedule booking visit" },
  { icon: FileText, label: "Medical Records", href: "/dashboard/records", keywords: "lab report documents history" },
  { icon: ClipboardList, label: "Prescriptions", href: "/dashboard/prescriptions", keywords: "rx medicines doctor notes" },
  { icon: Pill, label: "Medicines", href: "/dashboard/medicines", keywords: "pharmacy catalog stock" },
  { icon: Droplets, label: "Blood Bank", href: "/dashboard/blood-bank", keywords: "donors camps urgent blood" },
  { icon: Pill, label: "Medicine Reminders", href: "/dashboard/reminders", keywords: "pills schedule daily dose" },
  { icon: Brain, label: "Symptom Checker", href: "/dashboard/symptoms", keywords: "ai triage symptoms urgency" },
  { icon: User, label: "Profile", href: "/dashboard/profile", keywords: "blood group emergency contact" },
  { icon: Settings, label: "Settings", href: "/dashboard/settings", keywords: "password security account" },
];

export function DashboardHeader() {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const { user, token, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setShowMobileMenu(false);
    setShowNotifications(false);
    setShowSearchResults(false);
  }, [pathname]);

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }

    let cancelled = false;
    const loadAlerts = async () => {
      const [emgRes, apptRes, remRes] = await Promise.all([
        apiFetch<{ emergencies?: Emergency[] }>("/api/emergency?patientId=me", { suppressAuthRedirect: true }),
        apiFetch<{ appointments?: Appointment[] }>("/api/appointments", { suppressAuthRedirect: true }),
        apiFetch<{ reminders?: Reminder[] }>("/api/reminders", { suppressAuthRedirect: true }),
      ]);

      if (cancelled) return;
      const live: PortalNotification[] = [];

      const activeEmg = (emgRes.data.emergencies || []).find(
        (e) => !["completed", "cancelled"].includes(e.status)
      );
      if (activeEmg) {
        live.push({
          id: `emg-${activeEmg.id}`,
          type: "emergency",
          title: `Active SOS #${activeEmg.id}: ${activeEmg.status.replaceAll("_", " ")}`,
          message: activeEmg.assignedAmbulanceId
            ? `Ambulance ${activeEmg.assignedAmbulanceId} dispatched${activeEmg.estimatedArrival ? ` • ETA ${activeEmg.estimatedArrival} min` : ""}`
            : "Awaiting medical staff dispatch approval",
          href: "/emergency",
          isRead: false,
        });
      }

      const nextAppt = (apptRes.data.appointments || []).find(
        (a) => a.status === "scheduled" || a.status === "pending"
      );
      if (nextAppt) {
        live.push({
          id: `appt-${nextAppt._id}`,
          type: "appointment",
          title:
            nextAppt.status === "scheduled"
              ? `Approved: ${nextAppt.doctorName}`
              : `Pending Approval: ${nextAppt.doctorName}`,
          message: `${nextAppt.date} at ${nextAppt.time} • ${nextAppt.hospital}`,
          href: "/dashboard/appointments",
          isRead: nextAppt.status === "scheduled",
        });
      }

      const pendingMed = (remRes.data.reminders || []).find((r) => !r.taken);
      if (pendingMed) {
        live.push({
          id: `rem-${pendingMed._id}`,
          type: "reminder",
          title: `Due Reminder: ${pendingMed.name}`,
          message: `${pendingMed.dosage} scheduled at ${pendingMed.time}`,
          href: "/dashboard/reminders",
          isRead: false,
        });
      }

      setNotifications(live);
    };

    void loadAlerts();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.keywords.includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  const unreadCount = notifications.filter((n) => !readIds[n.id] && !n.isRead).length;

  const markAllRead = () => {
    const next: Record<string, boolean> = {};
    notifications.forEach((n) => {
      next[n.id] = true;
    });
    setReadIds(next);
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore network failure during client logout
    }
    logout();
    setShowMobileMenu(false);
    toast.success("Signed out cleanly");
    router.push("/login");
  };

  const getNotificationIcon = (type: PortalNotification["type"]) => {
    switch (type) {
      case "emergency":
        return AlertTriangle;
      case "appointment":
        return Calendar;
      case "reminder":
        return Pill;
      default:
        return Bell;
    }
  };

  return (
    <>
      <header className="h-16 bg-background/85 backdrop-blur-xl border-b border-border sticky top-0 z-30">
        <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setShowMobileMenu((prev) => !prev)}
              aria-label={showMobileMenu ? "Close navigation menu" : "Open navigation menu"}
              className="lg:hidden p-2 hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
            >
              {showMobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="hidden md:block truncate">
              <h1 className="text-base font-semibold truncate">
                Welcome back, {user?.name?.split(" ")[0] || "Patient"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {new Date().toLocaleDateString("en-US", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:block relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                aria-label="Quick search portal"
                placeholder="Jump to hospitals, Rx, blood bank..."
                value={searchQuery}
                onFocus={() => setShowSearchResults(true)}
                onBlur={() => setTimeout(() => setShowSearchResults(false), 180)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setSearchQuery(e.target.value);
                  setShowSearchResults(true);
                }}
                onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                  if (e.key === "Enter" && searchResults[0]) {
                    router.push(searchResults[0].href);
                    setSearchQuery("");
                    setShowSearchResults(false);
                  } else if (e.key === "Escape") {
                    setShowSearchResults(false);
                  }
                }}
                className="w-56 lg:w-64 pl-9 h-9 rounded-xl bg-secondary/50 border-white/10 text-sm"
              />
              {showSearchResults && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-11 glass-card p-1.5 shadow-xl z-50">
                  {searchResults.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onMouseDown={() => {
                        router.push(item.href);
                        setSearchQuery("");
                        setShowSearchResults(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <item.icon className="w-4 h-4 text-red-400 shrink-0" />
                      <span className="truncate font-medium">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link href="/emergency">
              <Button
                size="sm"
                className="rounded-xl bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white gap-2"
              >
                <AlertTriangle className="w-4 h-4" />
                <span className="hidden sm:inline">SOS</span>
              </Button>
            </Link>

            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                aria-label="Open notifications"
                onClick={() => setShowNotifications((prev) => !prev)}
                className="relative p-2 hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    className="absolute right-0 top-12 w-80 glass-card p-4 max-h-96 overflow-y-auto shadow-xl z-50"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-sm">Live Alerts</h3>
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4 text-center">
                        {token
                          ? "All caught up — no pending alerts."
                          : "Sign in to view live appointment and SOS alerts."}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {notifications.map((notification) => {
                          const Icon = getNotificationIcon(notification.type);
                          const isRead = readIds[notification.id] || notification.isRead;
                          return (
                            <Link
                              key={notification.id}
                              href={notification.href}
                              onClick={() => {
                                setReadIds((prev) => ({ ...prev, [notification.id]: true }));
                                setShowNotifications(false);
                              }}
                              className={cn(
                                "block p-3 rounded-xl transition-colors",
                                isRead ? "bg-white/5 hover:bg-white/10" : "bg-red-500/10 hover:bg-red-500/15"
                              )}
                            >
                              <div className="flex gap-3">
                                <div
                                  className={cn(
                                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                                    notification.type === "emergency"
                                      ? "bg-red-500/20 text-red-400"
                                      : notification.type === "appointment"
                                      ? "bg-blue-500/20 text-blue-400"
                                      : "bg-emerald-500/20 text-emerald-400"
                                  )}
                                >
                                  <Icon className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium truncate">{notification.title}</p>
                                  <p className="text-xs text-muted-foreground line-clamp-2">
                                    {notification.message}
                                  </p>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="hidden sm:flex items-center gap-3 pl-2.5 border-l border-border">
              <div
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-semibold text-sm"
                title={user?.name || "Patient"}
              >
                {user?.name?.charAt(0)?.toUpperCase() || "P"}
              </div>
            </div>

            {isAuthenticated && user ? (
              <Button
                size="sm"
                variant="outline"
                onClick={handleSignOut}
                className="rounded-xl gap-1.5 border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Sign Out</span>
              </Button>
            ) : (
              <Link href="/login">
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5">
                  <LogIn className="w-4 h-4" />
                  <span className="hidden md:inline">Sign In</span>
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      <AnimatePresence>
        {showMobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs"
            onClick={() => setShowMobileMenu(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 h-full bg-sidebar border-r border-sidebar-border flex flex-col p-4"
            >
              <div className="flex items-center justify-between pb-4 border-b border-sidebar-border">
                <Link href="/" className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-gradient-to-br from-red-500 to-red-700 rounded-xl flex items-center justify-center">
                    <Heart className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  <span className="font-bold">
                    Med<span className="text-red-500">Emergency</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setShowMobileMenu(false)}
                  aria-label="Close mobile menu"
                  className="p-2 rounded-lg hover:bg-white/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                        active
                          ? "bg-red-500/10 text-red-400"
                          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                      )}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {isAuthenticated && user && (
                <div className="pt-3 border-t border-sidebar-border">
                  <Button
                    variant="outline"
                    onClick={handleSignOut}
                    className="w-full rounded-xl gap-2 border-red-500/30 text-red-400"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out ({user.name?.split(" ")[0]})
                  </Button>
                </div>
              )}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
