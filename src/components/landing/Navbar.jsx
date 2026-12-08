"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Heart,
  Menu,
  X,
  Phone,
  Stethoscope,
  LogOut,
  LayoutDashboard,
  AlertTriangle,
} from "lucide-react";

const navLinks = [
  { name: "Emergency SOS", href: "/emergency" },
  { name: "Hospitals", href: "/dashboard/hospitals" },
  { name: "Blood Bank", href: "/dashboard/blood-bank" },
  { name: "Specialists", href: "/dashboard/specialists" },
  { name: "About", href: "/about" },
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const signedIn = mounted && isAuthenticated && user;
  const isStaff = Boolean(
    signedIn &&
      user.activePortal !== "patient" &&
      ["doctor", "hospital", "admin"].includes(user.role)
  );

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // client state clears regardless
    }
    logout();
    setIsOpen(false);
    toast.success("Signed out successfully");
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center shadow-sm shadow-red-600/20 group-hover:scale-105 transition-transform">
            <Heart className="w-4 h-4 text-white" fill="currentColor" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base font-bold tracking-tight">
              Med<span className="text-red-500">Emergency</span>
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "text-foreground bg-accent"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/70"
                )}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <a
            href="tel:108"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/15 transition-colors text-xs font-semibold tabular-nums"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <Phone className="w-3.5 h-3.5" />
            108
          </a>

          <Link href={isStaff ? "/staff" : "/staff/login"}>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              Staff Portal
            </Button>
          </Link>

          <div className="h-4 w-px bg-border mx-0.5" />

          <ThemeToggle />

          {signedIn ? (
            <>
              <Link href={isStaff ? "/staff" : "/dashboard"}>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  {isStaff ? "Command" : "Dashboard"}
                </Button>
              </Link>
              <Button
                onClick={handleSignOut}
                variant="ghost"
                size="sm"
                className="gap-1.5 text-muted-foreground hover:text-red-400"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button
                  size="sm"
                  className="bg-red-600 hover:bg-red-500 text-white shadow-sm shadow-red-600/25"
                >
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="lg:hidden flex items-center gap-2">
          <a
            href="tel:108"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold tabular-nums"
          >
            <Phone className="w-3.5 h-3.5" />
            108
          </a>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? "Close menu" : "Open menu"}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-border hover:bg-accent transition-colors cursor-pointer"
          >
            {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl overflow-hidden"
          >
            <div className="max-w-7xl mx-auto px-4 py-4 space-y-1.5">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    pathname === link.href
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  )}
                >
                  <span>{link.name}</span>
                  {link.href === "/emergency" && (
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                  )}
                </Link>
              ))}

              <div className="pt-3 mt-3 border-t border-border space-y-2">
                <Link href={isStaff ? "/staff" : "/staff/login"} className="block">
                  <Button
                    variant="outline"
                    className="w-full justify-start gap-2 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/10"
                  >
                    <Stethoscope className="w-4 h-4" />
                    Medical Staff Portal
                  </Button>
                </Link>
                {signedIn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link href={isStaff ? "/staff" : "/dashboard"}>
                      <Button variant="outline" className="w-full gap-1.5">
                        <LayoutDashboard className="w-4 h-4" />
                        {isStaff ? "Command" : "Dashboard"}
                      </Button>
                    </Link>
                    <Button
                      onClick={handleSignOut}
                      variant="outline"
                      className="w-full gap-1.5 border-red-500/30 text-red-400"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/login">
                      <Button variant="outline" className="w-full">
                        Sign In
                      </Button>
                    </Link>
                    <Link href="/register">
                      <Button className="w-full bg-red-600 hover:bg-red-500 text-white">
                        Get Started
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
