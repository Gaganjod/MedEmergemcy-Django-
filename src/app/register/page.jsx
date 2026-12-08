"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  User,
  Phone,
  AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { toast } from "sonner";

const onboardingSteps = [
  { code: "01", text: "Store blood type, allergies, and emergency phone contacts." },
  { code: "02", text: "Submit GPS emergency SOS alerts with instant tracking." },
  { code: "03", text: "Reserve hospital ward beds with verified INR daily rates." },
  { code: "04", text: "Upload lab documents and manage daily dose reminders." },
];

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [ephemeralMode, setEphemeralMode] = useState(false);
  const login = useAuthStore((state) => state.login);

  useEffect(() => {
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.persistent === false) {
          setEphemeralMode(true);
        }
      })
      .catch(() => {});
  }, []);

  const passwordsMatch = !confirmPassword || password === confirmPassword;
  const passwordValid = !password || password.length >= 6;

  const handleRegister = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, name, role: "patient", phone }),
      });

      const data = await response.json();

      if (response.ok && data.user && data.token) {
        login({ ...data.user, role: "patient", activePortal: "patient" }, data.token);
        toast.success("Account created cleanly.");
        window.location.assign("/dashboard");
      } else {
        toast.error(data.error || "Registration failed");
        setIsLoading(false);
      }
    } catch {
      toast.error("Registration failed. Please try again.");
      setIsLoading(false);
    }
  };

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
                Patient Onboarding
              </span>
            </div>
          </Link>
        </div>

        <div className="space-y-8 max-w-md">
          <div className="space-y-4">
            <span className="inline-block font-mono text-[11px] uppercase tracking-widest text-teal-400">
              Care Readiness
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Prepare your emergency profile before urgent care is needed.
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Your account links emergency contacts, allergy records, hospital bookings, and scheduled care with authorized clinicians.
            </p>
          </div>

          <div className="rounded-xl border border-[#242e33] bg-[#161e22] divide-y divide-[#242e33]">
            {onboardingSteps.map((item) => (
              <div key={item.code} className="p-3.5 flex items-start gap-3 text-sm text-zinc-200">
                <span className="font-mono text-xs text-teal-400 mt-0.5 shrink-0">{item.code}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-400 border-t border-[#242e33] pt-6">
          <span>Emergency Helpline: 108</span>
          <Link href="/privacy" className="text-zinc-300 hover:underline">
            Privacy Policy
          </Link>
        </div>
      </aside>

      {/* Right Registration Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 overflow-y-auto">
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

        <div className="w-full max-w-[420px] mx-auto py-8">
          <div className="mb-7">
            <p className="font-mono text-[11px] uppercase tracking-widest text-primary mb-2">
              Patient Registration
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Create your account
            </h2>
            <p className="text-sm text-muted-foreground">
              Set up your patient portal credentials in under a minute.
            </p>
          </div>

          {ephemeralMode && (
            <div className="mb-5 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs space-y-1.5">
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                Cloud Database Not Attached Yet
              </p>
              <p className="text-muted-foreground leading-relaxed">
                This deployment is currently running without a shared cloud database (`MONGODB_URI` / `DATABASE_URL`). New accounts created here only persist inside a single server instance until cloud MongoDB (`MedicalDjango`) is connected in Vercel Environment Variables. Use <span className="font-mono text-foreground">patient@demo.com</span> / <span className="font-mono text-foreground">demo123</span> on Sign In to test across instances.
              </p>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Full Name
              </Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Rohan Verma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 h-11 rounded-lg"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Email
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
                <Label htmlFor="phone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Phone Number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91-9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-10 h-11 rounded-lg"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Password
                </Label>
                {!passwordValid && (
                  <span className="text-[11px] text-amber-600 dark:text-amber-400">Min 6 characters</span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create password (6+ chars)"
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

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="confirmPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Confirm Password
                </Label>
                {!passwordsMatch && (
                  <span className="text-[11px] text-red-600 dark:text-red-400">Passwords do not match</span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={!passwordsMatch}
                  className="pl-10 h-11 rounded-lg"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-lg font-semibold mt-2"
            >
              {isLoading ? "Creating account..." : "Create Patient Account"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-foreground font-semibold hover:text-primary transition-colors">
              Sign in
            </Link>
          </p>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Need urgent medical dispatch?{" "}
          <Link href="/emergency" className="text-red-700 dark:text-red-400 font-semibold hover:underline inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Trigger SOS directly
          </Link>
        </div>
      </div>
    </div>
  );
}
