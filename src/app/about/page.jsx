"use client";

import Link from "next/link";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  Heart,
  Clock,
  Users,
  Award,
  Building2,
  Ambulance,
  Stethoscope,
  ArrowRight,
} from "lucide-react";

const stats = [
  { label: "Hospitals Connected", value: "127+", icon: Building2 },
  { label: "Emergency Responses", value: "3,256+", icon: Ambulance },
  { label: "Verified Doctors", value: "892+", icon: Stethoscope },
  { label: "Lives Impacted", value: "15,000+", icon: Heart },
];

const values = [
  {
    icon: Clock,
    title: "Rapid Response",
    description:
      "Every second counts in emergencies. Our dispatch workflow connects you to the nearest available care within minutes.",
  },
  {
    icon: ShieldCheck,
    title: "Trust & Clinical Isolation",
    description:
      "Role-isolated authentication separates patient self-service from medical staff dispatch and ward controls.",
  },
  {
    icon: Users,
    title: "Community Blood Network",
    description:
      "Real-time blood bank discovery and volunteer donor coordination across local hospitals and emergency camps.",
  },
  {
    icon: Award,
    title: "Operational Clarity",
    description:
      "Structured vitals, digital prescriptions, and live bed availability keep patients and clinicians aligned.",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen">
      <Navbar />

      <section className="py-20 lg:py-24 relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 grid-pattern opacity-70 pointer-events-none" />
        <div className="absolute inset-0 radial-gradient pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold mb-6">
            <Heart className="w-3.5 h-3.5" />
            Our Mission
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] mb-6">
            Saving lives through{" "}
            <span className="text-gradient">faster emergency care.</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            MedEmergency bridges the critical gap between emergency onset and hospital readiness — uniting live ambulance dispatch, bed inventory, and patient health telemetry.
          </p>
        </div>
      </section>

      <section className="py-14 border-b border-border/60 bg-secondary/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="clinical-surface p-6 text-center">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-3 text-red-400">
                  <stat.icon className="w-5 h-5" />
                </div>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums mb-1">
                  {stat.value}
                </div>
                <div className="text-xs text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Why We Built This
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Eliminating delays when seconds decide outcomes.
              </h2>
              <div className="space-y-4 text-muted-foreground leading-relaxed">
                <p>
                  In medical emergencies, time spent calling hospitals to verify bed availability or explaining patient history slows down life-saving intervention.
                </p>
                <p>
                  MedEmergency connects GPS-located patient SOS alerts directly to hospital staff command desks, allowing clinicians to triage severity, dispatch ambulances, and reserve receiving beds in one unified workflow.
                </p>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link href="/emergency">
                  <Button className="rounded-xl bg-red-600 hover:bg-red-500 text-white gap-2">
                    Open Emergency SOS
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/dashboard/hospitals">
                  <Button variant="outline" className="rounded-xl">
                    Browse Hospitals
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="glass-card p-3 relative">
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-secondary">
                  <img
                    src="https://images.unsplash.com/photo-1551190822-a9333d879b1f?w=900&h=675&fit=crop"
                    alt="Emergency medical team coordinating care"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-3 p-4 rounded-xl bg-secondary/60 border border-border/70 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold">Verified Care Network</div>
                      <div className="text-xs text-muted-foreground">
                        HospitalStaff &amp; Admin RBAC Protection
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-emerald-400 font-semibold">
                    24/7 ACTIVE
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 border-t border-border/60 bg-secondary/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-2">
              Core Principles
            </p>
            <h2 className="text-3xl font-bold tracking-tight">
              Designed for calm under pressure.
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {values.map((value) => (
              <div key={value.title} className="clinical-surface p-6">
                <div className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center mb-4 text-red-400">
                  <value.icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-semibold mb-2">{value.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
