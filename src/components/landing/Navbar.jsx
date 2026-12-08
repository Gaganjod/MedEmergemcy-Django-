"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Menu,
  X,
  AlertTriangle,
  HeartPulse,
  Phone,
  LogOut,
  ShieldCheck,
  Stethoscope,
  LayoutDashboard,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuthStore } from "@/lib/store";
import { getDefaultPortalPath, isAdminSession, isStaffSession, performLogout } from "@/lib/auth";

const navLinks = [
  { name: "Emergency SOS", href: "/emergency" },
  { name: "Hospitals & Beds", href: "/dashboard/hospitals" },
  { name: "Specialists", href: "/dashboard/specialists" },
  { name: "Blood Bank", href: "/dashboard/blood-bank" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const { user, isAuthenticated, token } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const signedIn = Boolean(mounted && isAuthenticated && user && token);
  const portalHref = getDefaultPortalPath(user);
  const isAdmin = isAdminSession(user);
  const isStaff = isStaffSession(user);
  const PortalIcon = isAdmin ? ShieldCheck : isStaff ? Stethoscope : LayoutDashboard;
  const portalLabel = isAdmin
    ? "Admin Console"
    : isStaff
    ? "Staff Console"
    : "Patient Portal";

  const handleSignOut = () =>
    performLogout({
      redirectTo: isStaff ? "/staff/login" : "/login",
      toastMessage: "Signed out of MedEmergency",
    });

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-150 ${
        scrolled
          ? "bg-background border-b border-border shadow-xs"
          : "bg-background border-b border-border/80"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <HeartPulse className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight leading-none">
                MedEmergency
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">
                Clinical Care Portal
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <ThemeToggle />
            {signedIn ? (
              <>
                <Link href={portalHref} prefetch={false}>
                  <Button variant="outline" size="sm" className="text-xs font-medium rounded-lg gap-1.5">
                    <PortalIcon className="w-3.5 h-3.5 text-primary" />
                    {portalLabel}
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="text-xs font-medium text-muted-foreground hover:text-red-700 dark:hover:text-red-400 rounded-lg gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link href="/staff/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs font-medium text-muted-foreground hover:text-foreground rounded-lg"
                  >
                    Staff &amp; Admin
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" size="sm" className="text-xs font-medium rounded-lg">
                    Patient Sign In
                  </Button>
                </Link>
              </>
            )}
            <Link href="/emergency">
              <Button
                size="sm"
                className="rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold gap-1.5"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                SOS Dispatch
              </Button>
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <Link href="/emergency">
              <Button
                size="sm"
                className="h-9 px-3 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold text-xs gap-1"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                SOS
              </Button>
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border bg-card hover:bg-secondary transition-colors cursor-pointer"
            >
              {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isOpen && (
          <div className="lg:hidden py-4 border-t border-border space-y-3">
            <div className="grid gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-secondary"
                >
                  {link.name}
                </Link>
              ))}
            </div>

            <div className="pt-3 border-t border-border grid grid-cols-2 gap-2.5">
              {signedIn ? (
                <>
                  <Link href={portalHref} prefetch={false}>
                    <Button variant="outline" className="w-full rounded-lg gap-1.5">
                      <PortalIcon className="w-3.5 h-3.5" />
                      {portalLabel}
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSignOut}
                    className="w-full rounded-lg gap-1.5 text-red-700 dark:text-red-400"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="outline" className="w-full rounded-lg">
                      Patient Sign In
                    </Button>
                  </Link>
                  <Link href="/staff/login">
                    <Button variant="outline" className="w-full rounded-lg">
                      Staff &amp; Admin
                    </Button>
                  </Link>
                </>
              )}
              <a href="tel:108" className="col-span-2">
                <Button variant="secondary" className="w-full rounded-lg gap-2">
                  <Phone className="w-4 h-4 text-red-600" />
                  Call 108 National Ambulance Helpline
                </Button>
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
