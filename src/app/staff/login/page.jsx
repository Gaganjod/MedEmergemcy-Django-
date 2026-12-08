"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  ArrowRight,
  Stethoscope,
  Ambulance,
  CalendarCheck,
  BedDouble,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { toast } from "sonner";

const STAFF_ROLES = ["doctor", "hospital", "admin"];

const staffCapabilities = [
  { icon: Ambulance, label: "Approve SOS requests & dispatch live ambulance units" },
  { icon: CalendarCheck, label: "Confirm or reschedule patient OPD appointments" },
  { icon: BedDouble, label: "Control General, Oxygen, ER & ICU ward occupancy" },
  { icon: ShieldCheck, label: "Enforced HospitalStaff & Administrator RBAC isolation" },
];

export default function StaffLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const performStaffLogin = async (loginEmail, loginPassword) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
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
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        toast.error("Access denied: Use Patient Portal Login for patient accounts.");
        setIsLoading(false);
        return;
      }

      login({ ...data.user, activePortal: data.user.activePortal || "staff" }, data.token);
      toast.success(`Signed in to Staff Portal as ${data.user.name}`);
      router.push("/staff");
    } catch {
      toast.error("Unable to reach authentication server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performStaffLogin(email, password);
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Architectural Clinical Staff Panel */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[44%] relative overflow-hidden bg-[#09090b] text-white border-r border-white/[0.08] flex-col justify-between p-12">
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.16), transparent 55%)",
          }}
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight block leading-none">
                Med<span className="text-emerald-400">Staff</span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-300/80">
                Clinical Command Center
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-semibold mb-5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Restricted Clinical Access
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-[1.1] mb-4">
              Hospital operations &amp; rapid ER dispatch.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Dedicated clinical workspace for doctors, hospital coordinators, and administrators to triage SOS cases and manage bed capacity.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 space-y-3.5">
            {staffCapabilities.map((item) => (
              <div key={item.label} className="flex items-center gap-3 text-sm text-zinc-200">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500 border-t border-white/[0.08] pt-6">
          <span>HospitalStaff &amp; Admin Scope</span>
          <Link href="/login" className="text-zinc-300 hover:text-white transition-colors">
            Patient Login &rarr;
          </Link>
        </div>
      </aside>

      {/* Right Staff Login Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center">
              <Stethoscope className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Med<span className="text-emerald-400">Staff</span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="inline-flex p-0.5 rounded-lg bg-secondary border border-border text-xs">
              <Link
                href="/login"
                className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground transition-colors"
              >
                Patient
              </Link>
              <span className="px-2.5 py-1 rounded-md bg-background text-emerald-400 font-medium shadow-xs">
                Staff Portal
              </span>
            </div>
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-[400px] mx-auto py-10">
          <div className="mb-8">
            <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-400 mb-2">
              Clinician Authentication
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Staff Sign In
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in with authorized doctor, hospital, or administrator credentials.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="staff-email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Staff Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="staff-email"
                  type="email"
                  placeholder="doctor@hospital.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="staff-password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="staff-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter staff password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-11 rounded-xl"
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
              className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm shadow-emerald-600/20 mt-2"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Open Staff Command Portal
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 p-4 rounded-xl bg-secondary/50 border border-border flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-foreground">Patient Account?</p>
              <p className="text-muted-foreground mt-0.5">Return to the patient sign-in portal</p>
            </div>
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 font-semibold hover:bg-red-500/20 transition-colors shrink-0"
            >
              Patient Login &rarr;
            </Link>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Authenticated staff session with strict RBAC portal separation
        </div>
      </div>
    </div>
  );
}
