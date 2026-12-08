"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ThemeToggle from "@/components/ThemeToggle";
import {
  Heart,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Ambulance,
  BedDouble,
  CalendarCheck,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { toast } from "sonner";

const capabilities = [
  { icon: Ambulance, label: "Staff-approved SOS & live ambulance tracking" },
  { icon: BedDouble, label: "Real-time hospital bed availability & booking" },
  { icon: CalendarCheck, label: "Specialist appointment scheduling & OPD status" },
  { icon: ShieldCheck, label: "Encrypted prescriptions, vitals & health records" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const performLogin = async (loginEmail, loginPassword) => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          portal: "patient",
        }),
      });

      const data = await response.json();

      if (response.ok && data.user && data.token) {
        login({ ...data.user, role: "patient", activePortal: "patient" }, data.token);
        toast.success(`Welcome back, ${data.user.name}!`);
        router.push("/dashboard");
      } else {
        toast.error(data.error || "Invalid email or password");
      }
    } catch {
      toast.error("Unable to reach Django authentication server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left Architectural Clinical Panel */}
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
              "radial-gradient(circle at 20% 20%, rgba(225, 29, 72, 0.16), transparent 55%)",
          }}
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center shadow-lg shadow-red-600/20">
              <Heart className="w-5 h-5 text-white" fill="currentColor" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight block leading-none">
                Med<span className="text-red-500">Emergency</span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                Patient Care Portal
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              24/7 Patient Access
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-[1.1] mb-4">
              Your health history, ready when seconds matter.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Sign in to track live ambulance dispatches, reserve hospital ward beds, manage daily prescriptions, and access clinical records.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 space-y-3.5">
            {capabilities.map((item) => (
              <div key={item.label} className="flex items-center gap-3 text-sm text-zinc-200">
                <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-red-400 shrink-0">
                  <item.icon className="w-4 h-4" />
                </div>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500 border-t border-white/[0.08] pt-6">
          <span>Emergency Helpline: 108</span>
          <Link href="/emergency" className="text-red-400 hover:text-red-300 font-medium inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Guest SOS Access
          </Link>
        </div>
      </aside>

      {/* Right Authentication Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="lg:hidden inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" fill="currentColor" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Med<span className="text-red-500">Emergency</span>
            </span>
          </Link>

          <div className="ml-auto flex items-center gap-2.5">
            <div className="inline-flex p-0.5 rounded-lg bg-secondary border border-border text-xs">
              <span className="px-2.5 py-1 rounded-md bg-background text-foreground font-medium shadow-xs">
                Patient
              </span>
              <Link
                href="/staff/login"
                className="px-2.5 py-1 rounded-md text-muted-foreground hover:text-emerald-400 transition-colors"
              >
                Staff Portal
              </Link>
            </div>
            <ThemeToggle />
          </div>
        </div>

        <div className="w-full max-w-[400px] mx-auto py-10">
          <div className="mb-8">
            <p className="font-mono text-[11px] uppercase tracking-widest text-red-400 mb-2">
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
            <div className="space-y-2">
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
                  className="pl-10 h-11 rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() =>
                    toast.info(
                      "Contact your hospital administrator or create a new patient account to reset credentials."
                    )
                  }
                  className="text-xs text-red-400 hover:text-red-300 cursor-pointer font-medium"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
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
              className="w-full h-11 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold shadow-sm shadow-red-600/20 mt-2"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign In to Dashboard
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            New to MedEmergency?{" "}
            <Link href="/register" className="text-foreground font-semibold hover:text-red-400 transition-colors">
              Create patient account
            </Link>
          </p>

          <div className="mt-6 p-4 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/20 flex items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-semibold text-foreground">Medical Staff or Doctor?</p>
              <p className="text-muted-foreground mt-0.5">Use the dedicated clinical portal</p>
            </div>
            <Link
              href="/staff/login"
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold hover:bg-emerald-500/25 transition-colors shrink-0"
            >
              Staff Login &rarr;
            </Link>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          In an immediate life-threatening emergency?{" "}
          <Link href="/emergency" className="text-red-400 font-semibold hover:underline">
            Trigger SOS without signing in
          </Link>
        </div>
      </div>
    </div>
  );
}
