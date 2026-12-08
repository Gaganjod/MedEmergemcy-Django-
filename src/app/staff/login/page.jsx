"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeToggle from "@/components/ThemeToggle";
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Stethoscope,
  Ambulance,
  CalendarCheck,
  BedDouble,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import {
  STAFF_ROLES,
  getDefaultPortalPath,
  isAdminSession,
  isStaffSession,
  performLogout,
} from "@/lib/auth";
import { toast } from "sonner";

const staffCapabilities = [
  { icon: Ambulance, label: "Review SOS requests and assign ambulance units" },
  { icon: CalendarCheck, label: "Confirm or decline pending OPD appointments" },
  { icon: BedDouble, label: "Update hospital ward tariffs and bed admissions" },
  { icon: ShieldCheck, label: "Dedicated Admin Console for users and audit activity" },
];

function safeStaffTarget(raw, role) {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    if (raw === "/admin/login" || raw === "/admin/login/") {
      return role === "admin" ? "/admin" : "/staff";
    }
    if (raw.startsWith("/admin") && role === "admin") return raw;
    if (raw.startsWith("/staff") && !raw.startsWith("/staff/login")) return raw;
  }
  return role === "admin" ? "/admin" : "/staff";
}

function StaffLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showSeededRef, setShowSeededRef] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const searchParams = useSearchParams();
  const { user, isAuthenticated, token, login } = useAuthStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
          portal: "staff",
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.user || !data.token) {
        toast.error(data.error || "Invalid staff credentials");
        setIsLoading(false);
        return;
      }

      if (!STAFF_ROLES.includes(data.user.role)) {
        await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
        toast.error("Access denied: Use Patient Portal Login for patient accounts.");
        setIsLoading(false);
        return;
      }

      login({ ...data.user, activePortal: data.portal || "staff" }, data.token);
      toast.success(`Signed in as ${data.user.name}.`);
      const target = safeStaffTarget(searchParams.get("next"), data.user.role);
      window.location.assign(target);
    } catch {
      toast.error("Unable to reach authentication server. Please try again.");
      setIsLoading(false);
    }
  };

  const activeSession = Boolean(mounted && isAuthenticated && user && token);
  const staffSignedIn = isStaffSession(user);
  const adminSignedIn = isAdminSession(user);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Architectural Clinical Staff Panel */}
      <aside className="dark-panel hidden lg:flex lg:w-[44%] bg-[#101618] text-white border-r border-[#242e33] flex-col justify-between p-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0f766e] text-white flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block leading-none">
                MedStaff
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                Clinical &amp; Admin Command
              </span>
            </div>
          </Link>
        </div>

        <div className="space-y-7 max-w-md">
          <div className="space-y-4">
            <span className="inline-block font-mono text-[11px] uppercase tracking-widest text-teal-400">
              Restricted Clinical Access
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Hospital triage, ambulance dispatch, and administrative control.
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Unified sign-in gateway for authorized doctors, hospital coordinators, and system administrators.
            </p>
          </div>

          <div className="rounded-xl border border-[#242e33] bg-[#161e22] divide-y divide-[#242e33]">
            {staffCapabilities.map((item) => (
              <div key={item.label} className="p-3.5 flex items-center gap-3 text-sm text-zinc-200">
                <item.icon className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[#242e33] bg-[#161e22] p-4 space-y-2 text-xs">
            <p className="font-mono uppercase tracking-wider text-teal-400">Role Routing</p>
            <p className="text-zinc-300 leading-relaxed">
              <strong className="text-white">System Admin</strong> accounts open <span className="font-mono text-zinc-100">/admin</span> (plus <span className="font-mono text-zinc-100">/staff</span> &amp; <span className="font-mono text-zinc-100">/django-admin/</span>).
            </p>
            <p className="text-zinc-300 leading-relaxed">
              <strong className="text-white">Medical Staff</strong> (<span className="font-mono text-zinc-100">doctor</span> / <span className="font-mono text-zinc-100">hospital</span>) accounts open <span className="font-mono text-zinc-100">/staff</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-400 border-t border-[#242e33] pt-6">
          <span>HospitalStaff and Admin Roles</span>
          <Link href="/login" className="text-zinc-300 hover:underline">
            Patient Login
          </Link>
        </div>
      </aside>

      {/* Right Staff Login Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight">MedStaff</span>
          </Link>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="inline-flex p-0.5 rounded-lg bg-secondary border border-border text-xs">
              <Link
                href="/login"
                className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
              >
                Patient
              </Link>
              <span className="px-2.5 py-1 rounded-md bg-card text-primary font-medium">
                Staff &amp; Admin
              </span>
            </div>
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-[420px] mx-auto py-8 space-y-6">
          {activeSession && (
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono uppercase tracking-wider text-primary text-[10px]">
                    Active Session
                  </p>
                  <p className="font-semibold text-sm text-foreground mt-0.5">
                    {user.name} ({user.role})
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    performLogout({
                      redirectTo: "/staff/login",
                      toastMessage: "Signed out cleanly",
                    })
                  }
                  className="h-8 text-xs text-red-700 dark:text-red-400 gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {adminSignedIn && (
                  <Link href="/admin" prefetch={false}>
                    <Button size="sm" className="h-8 rounded-md text-xs">
                      Open Admin Workspace
                    </Button>
                  </Link>
                )}
                {staffSignedIn && (
                  <Link href="/staff" prefetch={false}>
                    <Button size="sm" variant={adminSignedIn ? "outline" : "default"} className="h-8 rounded-md text-xs">
                      Open Staff Console
                    </Button>
                  </Link>
                )}
                {!staffSignedIn && (
                  <Link href={getDefaultPortalPath(user)} prefetch={false}>
                    <Button size="sm" variant="outline" className="h-8 rounded-md text-xs">
                      Return to Patient Portal
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          )}

          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-primary mb-2">
              Clinician &amp; Admin Authentication
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Staff &amp; Admin Sign In
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in with authorized doctor, hospital coordinator, or administrator credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="staff-email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Staff or Admin Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="staff-email"
                  type="email"
                  placeholder="staff@demo.com or admin@demo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="staff-password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                <Link href="/forgot-password" className="text-xs text-primary hover:underline font-medium">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="staff-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter staff password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-lg"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-lg font-semibold mt-2"
            >
              {isLoading ? "Authenticating..." : "Sign In to Clinical Workspace"}
            </Button>
          </form>

          {/* Seeded Evaluation Account Directory */}
          <div className="rounded-lg border border-border bg-secondary/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSeededRef((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <span>Seeded Admin &amp; Medical Staff Accounts</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showSeededRef ? "rotate-180" : ""}`}
              />
            </button>
            {showSeededRef && (
              <div className="px-4 pb-3.5 pt-1 border-t border-border space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">System Admin (/admin)</p>
                    <p className="font-mono text-[11px] text-muted-foreground">admin@demo.com / demo123</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    onClick={() => {
                      setEmail("admin@demo.com");
                      setPassword("demo123");
                    }}
                  >
                    Fill Admin
                  </Button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">Medical Staff (/staff)</p>
                    <p className="font-mono text-[11px] text-muted-foreground">staff@demo.com / demo123</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    onClick={() => {
                      setEmail("staff@demo.com");
                      setPassword("demo123");
                    }}
                  >
                    Fill Staff
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 rounded-lg bg-secondary border border-border flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-foreground">Patient Account?</p>
              <p className="text-muted-foreground mt-0.5">Return to the patient sign-in portal</p>
            </div>
            <Link href="/login">
              <Button size="sm" variant="outline" className="rounded-md text-xs shrink-0">
                Patient Login
              </Button>
            </Link>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Role-verified access across Clinical Staff and System Admin portals.
        </div>
      </div>
    </div>
  );
}

export default function StaffLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <StaffLoginForm />
    </Suspense>
  );
}
