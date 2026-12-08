"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  Ambulance,
  ArrowRight,
  BedDouble,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

const metrics = [
  { value: "8.5m", label: "Median dispatch ETA" },
  { value: "15K+", label: "Emergency responses" },
  { value: "500+", label: "Connected ward beds" },
  { value: "24/7", label: "Live clinical triage" },
];

export function HeroSection() {
  const [previewMode, setPreviewMode] = useState<"patient" | "staff">("patient");

  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div className="absolute inset-0 grid-pattern pointer-events-none opacity-80" />
      <div className="absolute inset-0 radial-gradient pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Editorial Copy & Primary Actions */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-xs font-semibold text-red-400">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span>24/7 Emergency Dispatch &amp; Hospital Coordination</span>
            </div>

            <div className="space-y-5">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]">
                Every second counts.
                <br />
                <span className="text-gradient">Clinical care in motion.</span>
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                Connect directly to nearby emergency units with live GPS triage,
                staff-approved ambulance dispatch, real-time ICU bed availability,
                and unified digital health records.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3.5">
              <Link href="/emergency">
                <Button
                  size="lg"
                  className="w-full sm:w-auto h-12 px-7 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold shadow-lg shadow-red-600/25 emergency-pulse gap-2.5"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Trigger Emergency SOS
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto h-12 px-7 rounded-xl font-medium"
                >
                  Open Patient Portal
                </Button>
              </Link>
              <Link href="/staff/login" className="sm:hidden">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full h-12 rounded-xl border-emerald-500/30 text-emerald-400"
                >
                  Medical Staff Login
                </Button>
              </Link>
            </div>

            {/* Crisp hairline metric strip */}
            <div className="pt-6 border-t border-border/70 grid grid-cols-2 sm:grid-cols-4 gap-6">
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <div className="text-2xl sm:text-3xl font-bold tracking-tight tabular-nums">
                    {metric.value}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {metric.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Product Telemetry Card */}
          <div className="lg:col-span-5">
            <motion.div
              initial={{ opacity: 0.85, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="glass-card p-5 sm:p-6 relative overflow-hidden"
            >
              {/* Top Mode Switcher */}
              <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-border/70">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Live Dispatch Feed
                  </span>
                </div>
                <div className="inline-flex p-0.5 rounded-lg bg-secondary/80 border border-border">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("patient")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      previewMode === "patient"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Patient SOS
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("staff")}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      previewMode === "staff"
                        ? "bg-background text-emerald-400 shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Staff Command
                  </button>
                </div>
              </div>

              {previewMode === "patient" ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/25 text-red-400 text-[11px] font-semibold uppercase tracking-wide">
                        Priority: Critical • Cardiac
                      </span>
                      <h3 className="text-base font-semibold mt-2">
                        Ambulance En Route
                      </h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        GT Road, Jalandhar • GPS Locked
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-2xl font-bold text-red-400 tabular-nums">
                        06:00
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        est. arrival
                      </div>
                    </div>
                  </div>

                  {/* Step Rail */}
                  <div className="p-3.5 rounded-xl bg-secondary/50 border border-border/70 space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                      <span className="text-foreground">1. SOS Logged</span>
                      <span className="text-foreground">2. Staff Approved</span>
                      <span className="text-emerald-400 font-semibold">3. Dispatched</span>
                      <span>4. Arrived</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-border overflow-hidden">
                      <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-red-500 to-emerald-500" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/70">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <Ambulance className="w-3.5 h-3.5 text-emerald-400" />
                        Unit Assigned
                      </div>
                      <div className="font-mono text-sm font-semibold">
                        PB-08-EM-108
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        ALS Cardiac Unit
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/70">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <BedDouble className="w-3.5 h-3.5 text-blue-400" />
                        Receiving ER
                      </div>
                      <div className="text-sm font-semibold truncate">
                        Patel Hospital
                      </div>
                      <div className="text-[11px] text-emerald-400 mt-0.5">
                        38 / 220 beds open
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-[11px] font-semibold uppercase tracking-wide">
                        <ShieldCheck className="w-3 h-3" />
                        RBAC Staff Queue
                      </span>
                      <h3 className="text-base font-semibold mt-2">
                        Incoming Triage &amp; Capacity
                      </h3>
                    </div>
                    <Stethoscope className="w-5 h-5 text-emerald-400" />
                  </div>

                  <div className="space-y-2.5">
                    {[
                      {
                        caseId: "SOS #104",
                        title: "Chest Pain • Model Town",
                        badge: "CRITICAL",
                        badgeClass: "bg-red-500/15 text-red-400 border-red-500/25",
                        action: "Unit PB-13 Dispatched",
                      },
                      {
                        caseId: "SOS #105",
                        title: "Road Trauma • GT Road",
                        badge: "HIGH",
                        badgeClass: "bg-amber-500/15 text-amber-400 border-amber-500/25",
                        action: "Ready for approval",
                      },
                    ].map((row) => (
                      <div
                        key={row.caseId}
                        className="p-3 rounded-xl bg-secondary/45 border border-border/70 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {row.caseId}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${row.badgeClass}`}
                            >
                              {row.badge}
                            </span>
                          </div>
                          <p className="text-sm font-medium truncate mt-1">
                            {row.title}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {row.action}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/70 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      Fleet Ready: <strong className="text-foreground">14 / 18</strong>
                    </span>
                    <span className="text-muted-foreground">
                      ER &amp; ICU Beds: <strong className="text-emerald-400">329 open</strong>
                    </span>
                  </div>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-border/70 flex items-center justify-between text-xs text-muted-foreground">
                <span>Role-isolated Django REST + Next.js</span>
                <Link
                  href={previewMode === "patient" ? "/emergency" : "/staff/login"}
                  className="font-medium text-foreground hover:text-red-400 inline-flex items-center gap-1 transition-colors"
                >
                  {previewMode === "patient" ? "Launch SOS" : "Staff Login"}
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
