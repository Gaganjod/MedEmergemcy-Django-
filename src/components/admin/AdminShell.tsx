"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Building2,
  Ambulance,
  Droplets,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuthStore } from "@/lib/store";
import { performLogout } from "@/lib/auth";
import { cn } from "@/lib/utils";

const adminSections = [
  {
    title: "Administration",
    items: [
      { icon: LayoutDashboard, label: "System Overview", href: "/admin" },
      { icon: Users, label: "Users & Roles", href: "/admin/users" },
      { icon: Building2, label: "Hospitals & Beds", href: "/admin/hospitals" },
    ],
  },
  {
    title: "Operations & Logs",
    items: [
      { icon: Ambulance, label: "Fleet & Emergencies", href: "/admin/fleet" },
      { icon: Droplets, label: "Blood Banks", href: "/admin/blood-bank" },
      { icon: ClipboardList, label: "Appointments & Audit", href: "/admin/audit" },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  const handleSignOut = () =>
    performLogout({
      redirectTo: "/staff/login?next=/admin",
      toastMessage: "Signed out of Admin Workspace",
    });

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-sidebar-border hidden lg:flex flex-col z-40">
      <div className="h-16 px-5 border-b border-sidebar-border flex items-center shrink-0">
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-foreground text-background flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight block leading-none">
              MedAdmin
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              System Governance
            </span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-5">
        {adminSections.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-card text-foreground border border-border"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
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
        <Link
          href="/staff"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Staff Dispatch Console</span>
        </Link>
        <a
          href="/django-admin/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Django Admin</span>
        </a>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:text-red-700 dark:hover:text-red-400 hover:bg-accent transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>

        {user && (
          <div className="mt-2 p-2.5 rounded-lg bg-card border border-border flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-secondary border border-border flex items-center justify-center font-semibold text-xs shrink-0">
              {user.name?.charAt(0)?.toUpperCase() || "A"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{user.name}</p>
              <p className="font-mono text-[10px] uppercase text-primary truncate">
                {user.role}
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

export function AdminHeader() {
  const { user } = useAuthStore();
  const [openMobile, setOpenMobile] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpenMobile(false);
  }, [pathname]);

  const handleSignOut = () =>
    performLogout({
      redirectTo: "/staff/login?next=/admin",
      toastMessage: "Signed out of Admin Workspace",
    });

  return (
    <>
      <header className="h-16 bg-background border-b border-border sticky top-0 z-30">
        <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setOpenMobile((prev) => !prev)}
              aria-label={openMobile ? "Close admin menu" : "Open admin menu"}
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-secondary cursor-pointer shrink-0"
            >
              {openMobile ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary border border-border text-xs font-semibold shrink-0">
              <ShieldCheck className="w-3.5 h-3.5 text-primary" />
              <span>Admin Workspace</span>
            </span>
            <span className="hidden md:inline text-xs text-muted-foreground truncate">
              Administrator: <strong className="text-foreground">{user?.name || "Admin"}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button size="sm" variant="outline" onClick={handleSignOut} className="h-9 rounded-lg gap-1.5">
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {openMobile && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50"
          onClick={() => setOpenMobile(false)}
        >
          <aside
            className="w-72 h-full bg-sidebar border-r border-sidebar-border flex flex-col p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-sidebar-border">
              <span className="font-bold text-sm">MedAdmin Console</span>
              <button
                type="button"
                onClick={() => setOpenMobile(false)}
                aria-label="Close admin menu"
                className="p-2 rounded-lg hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-4 space-y-4">
              {adminSections.map((sec) => (
                <div key={sec.title} className="space-y-1">
                  <p className="px-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {sec.title}
                  </p>
                  {sec.items.map((item) => {
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium",
                          active ? "bg-card text-foreground border border-border" : "text-muted-foreground"
                        )}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="pt-3 border-t border-sidebar-border space-y-2">
              <Link
                href="/staff"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>Staff Dispatch Console</span>
              </Link>
              <a
                href="/django-admin/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Django Admin</span>
              </a>
              {user && (
                <div className="p-2.5 rounded-lg bg-card border border-border flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-md bg-secondary border border-border flex items-center justify-center font-semibold text-xs shrink-0">
                    {user.name?.charAt(0)?.toUpperCase() || "A"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{user.name}</p>
                    <p className="font-mono text-[10px] uppercase text-primary truncate">
                      {user.role}
                    </p>
                  </div>
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={handleSignOut}
                className="w-full rounded-lg gap-2 border-red-500/30 text-red-700 dark:text-red-400"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
