"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-950" />
        <div className="absolute inset-0 grid-pattern opacity-20" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cyan-400/15 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col justify-center p-12 text-white">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Link href="/" className="flex items-center gap-3 mb-10">
              <div className="w-12 h-12 bg-white/15 backdrop-blur rounded-xl flex items-center justify-center">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <span className="text-2xl font-bold block">MedEmergency</span>
                <span className="text-xs uppercase tracking-wider text-emerald-200 font-semibold">
                  Medical Staff Command Portal
                </span>
              </div>
            </Link>

            <h1 className="text-4xl md:text-5xl font-bold mb-6">
              Hospital Operations
              <br />
              &amp; Rapid Dispatch
            </h1>
            <p className="text-lg text-white/80 mb-8 max-w-md">
              Separate clinical workstation for doctors and hospital coordinators to approve appointments, classify ER triage, and dispatch ambulances.
            </p>

            <div className="space-y-4">
              {[
                { icon: Ambulance, text: "Approve SOS Requests & Dispatch Ambulances" },
                { icon: CalendarCheck, text: "Review & Approve Patient Appointments" },
                { icon: BedDouble, text: "Manage Hospital Wards & Bed Occupancy" },
                { icon: ShieldCheck, text: "Strict HospitalStaff & Admin RBAC Protection" },
              ].map((item, i) => (
                <motion.div
                  key={item.text}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.08 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                    <item.icon className="w-4 h-4 text-emerald-200" />
                  </div>
                  <span className="text-sm">{item.text}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-4">
            <ShieldCheck className="w-4 h-4" />
            Medical Staff Portal Login
          </div>

          <div className="mb-7">
            <h2 className="text-3xl font-bold mb-2">Staff Sign In</h2>
            <p className="text-muted-foreground">
              Sign in with authorized doctor, hospital, or administrator credentials
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="staff-email">Staff Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="staff-email"
                  type="email"
                  placeholder="doctor@hospital.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-12 rounded-xl bg-secondary/50 border-white/10"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="staff-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="staff-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 h-12 rounded-xl bg-secondary/50 border-white/10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-lg text-white"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Open Staff Command Portal
                  <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 p-4 rounded-xl bg-white/5 border border-white/10 text-center text-sm">
            <p className="text-muted-foreground mb-1">Looking for the Patient Portal?</p>
            <Link href="/login" className="text-red-400 hover:text-red-300 font-semibold">
              Go to Patient Login &rarr;
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
