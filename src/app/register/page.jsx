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
  User,
  Phone,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { toast } from "sonner";

const onboardingHighlights = [
  "One-tap GPS emergency SOS & live ambulance ETAs",
  "Atomic hospital ward & ICU bed reservation",
  "Centralized lab reports, prescriptions & reminders",
  "Private patient-isolated JWT & session security",
];

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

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
        body: JSON.stringify({ email, password, name, role: "patient", phone }),
      });

      const data = await response.json();

      if (response.ok && data.user && data.token) {
        login({ ...data.user, role: "patient", activePortal: "patient" }, data.token);
        toast.success("Account created successfully!");
        router.push("/dashboard");
      } else {
        toast.error(data.error || "Registration failed");
      }
    } catch {
      toast.error("Registration failed. Please try again.");
    }

    setIsLoading(false);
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
              "radial-gradient(circle at 20% 25%, rgba(225, 29, 72, 0.16), transparent 55%)",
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
                Patient Onboarding
              </span>
            </div>
          </Link>
        </div>

        <div className="relative z-10 space-y-8 max-w-md">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold mb-5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Instant Care Readiness
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight leading-[1.1] mb-4">
              Prepare your emergency profile before you need it.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Your patient account connects blood group details, contacts, appointments, and emergency requests with verified regional hospitals.
            </p>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 space-y-3">
            {onboardingHighlights.map((item) => (
              <div key={item} className="flex items-start gap-3 text-sm text-zinc-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500 border-t border-white/[0.08] pt-6">
          <span>Emergency Helpline: 108</span>
          <Link href="/about" className="text-zinc-300 hover:text-white transition-colors">
            About MedEmergency &rarr;
          </Link>
        </div>
      </aside>

      {/* Right Registration Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 overflow-y-auto">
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

        <div className="w-full max-w-[420px] mx-auto py-8">
          <div className="mb-7">
            <p className="font-mono text-[11px] uppercase tracking-widest text-red-400 mb-2">
              Patient Registration
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Create your account
            </h2>
            <p className="text-sm text-muted-foreground">
              Set up your patient portal credentials in under a minute.
            </p>
          </div>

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
                  className="pl-10 h-11 rounded-xl"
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
                    className="pl-10 h-11 rounded-xl"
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
                    className="pl-10 h-11 rounded-xl"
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
                  <span className="text-[11px] text-amber-400">Min 6 characters</span>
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

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="confirmPassword" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Confirm Password
                </Label>
                {!passwordsMatch && (
                  <span className="text-[11px] text-red-400">Passwords do not match</span>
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
                  className="pl-10 h-11 rounded-xl"
                  required
                />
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
                  Create Patient Account
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-foreground font-semibold hover:text-red-400 transition-colors">
              Sign in
            </Link>
          </p>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Need urgent medical dispatch?{" "}
          <Link href="/emergency" className="text-red-400 font-semibold hover:underline inline-flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Trigger SOS directly
          </Link>
        </div>
      </div>
    </div>
  );
}
