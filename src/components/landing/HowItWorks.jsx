"use client";

import { motion } from "framer-motion";
import { Ambulance, Building2, CheckCircle2, MapPin, Smartphone } from "lucide-react";

const steps = [
  {
    code: "01",
    time: "0:00",
    icon: Smartphone,
    title: "Trigger SOS",
    description: "One tap opens emergency triage or five rapid taps dispatch a silent alert.",
  },
  {
    code: "02",
    time: "0:05",
    icon: MapPin,
    title: "Pinpoint GPS",
    description: "Coordinates resolve automatically to identify the nearest capable trauma center.",
  },
  {
    code: "03",
    time: "0:30",
    icon: Building2,
    title: "Hospital Triage",
    description: "On-duty medical staff review priority, symptoms, and patient history immediately.",
  },
  {
    code: "04",
    time: "1:00",
    icon: Ambulance,
    title: "Unit Dispatched",
    description: "An available ambulance is assigned with live driver contact and ETA tracking.",
  },
  {
    code: "05",
    time: "~8m",
    icon: CheckCircle2,
    title: "Care Arrives",
    description: "Paramedics and receiving ER teams coordinate arrival before handover.",
  },
];

export function HowItWorks() {
  return (
    <section className="py-24 border-y border-border/60 bg-secondary/20 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400 mb-3">
              Dispatch Protocol
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              From SOS tap to bedside readiness
            </h2>
          </div>
          <p className="text-sm text-muted-foreground max-w-sm">
            A deterministic 5-stage workflow eliminating phone handoffs and manual dispatch delays.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          {steps.map((step, index) => (
            <motion.div
              key={step.code}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="clinical-surface p-5 flex flex-col justify-between relative"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    STEP {step.code}
                  </span>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-secondary border border-border text-foreground">
                    {step.time}
                  </span>
                </div>

                <div className="w-10 h-10 rounded-xl bg-secondary border border-border flex items-center justify-center mb-4">
                  <step.icon className="w-5 h-5 text-red-400" />
                </div>

                <h3 className="text-base font-semibold mb-1.5">{step.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
