"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeToggle from "@/components/ThemeToggle";
import {
  HeartPulse,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Ambulance,
  BedDouble,
  CalendarCheck,
  ShieldCheck,
  AlertTriangle,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { performLogout } from "@/lib/auth";
import { toast } from "sonner";

const capabilities = [
  { icon: Ambulance, label: "Emergency SOS submission and dispatch status updates" },
  { icon: BedDouble, label: "Hospital bed discovery and server-locked daily ward rates" },
  { icon: CalendarCheck, label: "Specialist appointment scheduling and OPD confirmation" },
  { icon: ShieldCheck, label: "Private medical records, file attachments, and prescriptions" },
];

function safeNextPath(raw, fallback) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/staff") || raw.startsWith("/admin")) {
    return fallback;
  }
  return raw;
}

function PatientLoginForm() {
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

  const handleLogin = async (e) => {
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
          portal: "patient",
        }),
      });

      const data = await response.json();

      if (response.ok && data.user && data.token) {
        login({ ...data.user, role: "patient", activePortal: "patient" }, data.token);
        toast.success(`Welcome back, ${data.user.name}.`);
        const target = safeNextPath(searchParams.get("next"), "/dashboard");
        window.location.assign(target);
      } else {
        toast.error(data.error || "Invalid email or password");
        setIsLoading(false);
      }
    } catch {
      toast.error("Unable to reach authentication server. Please try again.");
      setIsLoading(false);
    }
  };

  const activeSession = Boolean(mounted && isAuthenticated && user && token);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Architectural Clinical Panel */}
      <aside className="dark-panel hidden lg:flex lg:w-[44%] bg-[#101618] text-white border-r border-[#242e33] flex-col justify-between p-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0f766e] text-white flex items-center justify-center">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block leading-none">
                MedEmergency
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                Patient Care Portal
              </span>
            </div>
          </Link>
        </div>

        <div className="space-y-8 max-w-md">
          <div className="space-y-4">
            <span className="inline-block font-mono text-[11px] uppercase tracking-widest text-teal-400">
              Patient Access
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Your clinical history and emergency profile in one workspace.
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Sign in to manage SOS dispatch requests, hospital bed reservations, prescriptions, uploaded documents, and scheduled appointments.
            </p>
          </div>

          <div className="rounded-xl border border-[#242e33] bg-[#161e22] divide-y divide-[#242e33]">
            {capabilities.map((item) => (
              <div key={item.label} className="p-3.5 flex items-center gap-3 text-sm text-zinc-200">
                <item.icon className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-400 border-t border-[#242e33] pt-6">
          <span>Emergency Helpline: 108</span>
          <Link href="/emergency" className="text-red-400 hover:underline font-medium inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Guest SOS Access
          </Link>
        </div>
      </aside>

      {/* Right Authentication Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <HeartPulse className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight">MedEmergency</span>
          </Link>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="inline-flex p-0.5 rounded-lg bg-secondary border border-border text-xs">
              <span className="px-2.5 py-1 rounded-md bg-card text-foreground font-medium">
                Patient
              </span>
              <Link
                href="/staff/login"
                className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
              >
                Staff &amp; Admin
              </Link>
            </div>
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-[400px] mx-auto py-8 space-y-6">
          {activeSession && (
            <div className="p-4 rounded-xl bg-secondary border border-border space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono uppercase tracking-wider text-primary text-[10px]">
                    Active Session
                  </p>
                  <p className="font-semibold text-sm text-foreground mt-0.5">
                    {user.name}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    performLogout({
                      redirectTo: "/login",
                      toastMessage: "Signed out cleanly",
                    })
                  }
                  className="h-8 text-xs text-red-700 dark:text-red-400 gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </Button>
              </div>
              <Link href="/dashboard" prefetch={false}>
                <Button size="sm" className="h-8 rounded-md text-xs">
                  Continue to Patient Dashboard
                </Button>
              </Link>
            </div>
          )}

          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-primary mb-2">
              Patient Sign In
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Welcome back
            </h2>
            <p className="text-sm text-muted-foreground">
              Enter your email and password to open your patient dashboard.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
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
              {isLoading ? "Signing in..." : "Sign In to Patient Portal"}
            </Button>
          </form>

          <div className="rounded-lg border border-border bg-secondary/40 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSeededRef((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <span>Seeded Patient Account</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showSeededRef ? "rotate-180" : ""}`}
              />
            </button>
            {showSeededRef && (
              <div className="px-4 pb-3 pt-1 border-t border-border flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-foreground">John Patient</p>
                  <p className="font-mono text-[11px] text-muted-foreground">patient@demo.com / demo123</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px]"
                  onClick={() => {
                    setEmail("patient@demo.com");
                    setPassword("demo123");
                  }}
                >
                  Fill Patient
                </Button>
              </div>
            )}
          </div>

          <p className="text-center text-sm text-muted-foreground">
            New to MedEmergency?{" "}
            <Link href="/register" className="text-foreground font-semibold hover:text-primary transition-colors">
              Create patient account
            </Link>
          </p>

          <div className="p-4 rounded-lg bg-secondary border border-border flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-foreground">Hospital Staff or Administrator?</p>
              <p className="text-muted-foreground mt-0.5">Use the dedicated clinical portal</p>
            </div>
            <Link href="/staff/login">
              <Button size="sm" variant="outline" className="rounded-md text-xs shrink-0">
                Staff Login
              </Button>
            </Link>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Immediate emergency?{" "}
          <Link href="/emergency" className="text-red-700 dark:text-red-400 font-semibold hover:underline">
            Trigger SOS without signing in
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <PatientLoginForm />
    </Suspense>
  );
}
