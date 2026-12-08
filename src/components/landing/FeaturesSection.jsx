"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Ambulance,
  ArrowUpRight,
  Brain,
  Building2,
  CalendarCheck,
  ClipboardList,
  Droplets,
  FileText,
  ShieldCheck,
} from "lucide-react";

const primaryCapabilities = [
  {
    icon: Ambulance,
    eyebrow: "Real-Time Dispatch",
    title: "Staff-Approved SOS & Live Ambulance Telemetry",
    description:
      "Patients trigger GPS emergency requests in seconds while hospital coordinators triage priority, assign ALS/BLS units, and broadcast live arrival ETAs.",
    href: "/emergency",
    cta: "Open SOS Dispatcher",
    highlights: ["5-tap silent SOS mode", "3-second status polling", "Direct 108 fallback"],
  },
  {
    icon: Building2,
    eyebrow: "Bed & Ward Inventory",
    title: "Hospital Directory & Atomic Ward Reservations",
    description:
      "Compare live bed capacity across Jalandhar & Phagwara hospitals, inspect transparent daily INR ward rates, and reserve General, Oxygen, ER, or ICU beds.",
    href: "/dashboard/hospitals",
    cta: "Explore Hospital Network",
    highlights: ["Turn-by-turn OSRM routing", "Live ICU & ER counts", "Instant booking codes"],
  },
];

const secondaryCapabilities = [
  {
    icon: CalendarCheck,
    title: "Specialist Appointments",
    description: "Book OPD consultations that route directly to hospital staff for confirmation.",
    href: "/dashboard/appointments",
  },
  {
    icon: ShieldCheck,
    title: "Medical Staff Command",
    description: "Role-isolated workspace for triage classification, fleet dispatch, and ward control.",
    href: "/staff/login",
  },
  {
    icon: ClipboardList,
    title: "Prescriptions & Pharmacy",
    description: "Access verified digital prescriptions, stock availability, and dosage schedules.",
    href: "/dashboard/prescriptions",
  },
  {
    icon: Droplets,
    title: "Blood Bank & Donors",
    description: "Locate blood inventory by group and connect with verified volunteer donors.",
    href: "/dashboard/blood-bank",
  },
  {
    icon: Brain,
    title: "Symptom Triage Assistant",
    description: "Evaluate acute symptoms quickly to match urgency levels with specialist care.",
    href: "/dashboard/symptoms",
  },
  {
    icon: FileText,
    title: "Health Records & Vitals",
    description: "Track heart rate, blood pressure, lab reports, and daily medication adherence.",
    href: "/dashboard/records",
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <p className="font-mono text-xs uppercase tracking-widest text-red-400 mb-3">
            Platform Architecture
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
            Built for critical minutes
            <br />
            <span className="text-muted-foreground">and everyday clinical care.</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            Every workflow connects patients, ambulances, blood banks, and hospital staff on a unified operational layer.
          </p>
        </div>

        {/* Flagship 2-column Bento row */}
        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          {primaryCapabilities.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
            >
              <Link href={item.href} className="block h-full group">
                <div className="glass-card p-7 sm:p-8 h-full flex flex-col justify-between transition-all duration-200 hover:border-foreground/20">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-6">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary border border-border text-xs font-medium text-muted-foreground">
                        <item.icon className="w-3.5 h-3.5 text-red-400" />
                        {item.eyebrow}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight mb-3 group-hover:text-red-400 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mb-6">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-5 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {item.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-md bg-secondary/70 border border-border/80 text-xs text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-foreground inline-flex items-center gap-1">
                      {item.cta}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Supporting 6-tile precision grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {secondaryCapabilities.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
            >
              <Link href={item.href} className="block h-full group">
                <div className="clinical-surface p-6 h-full transition-all duration-200 hover:border-foreground/20 hover:bg-accent/30">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-foreground group-hover:border-red-500/30 group-hover:text-red-400 transition-colors">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground/60 group-hover:text-foreground transition-colors" />
                  </div>
                  <h3 className="text-base font-semibold mb-1.5 group-hover:text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
