"use client";

import { motion } from "framer-motion";
import {
  Ambulance,
  Brain,
  Building2,
  CalendarCheck,
  ClipboardList,
  Droplets,
  Heart,
  Pill,
  ShieldCheck,
} from "lucide-react";

const features = [
  {
    icon: Ambulance,
    title: "Staff-Approved SOS Dispatch",
    description: "Patients send GPS emergencies while medical staff approve and dispatch live ambulances with ETA updates.",
    color: "from-red-500 to-orange-500",
    bgColor: "bg-red-500/10",
  },
  {
    icon: Building2,
    title: "Hospital Beds & Jalandhar Map",
    description: "Find nearest Jalandhar & Phagwara hospitals with live available bed counts and atomic ward booking.",
    color: "from-blue-500 to-cyan-500",
    bgColor: "bg-blue-500/10",
  },
  {
    icon: CalendarCheck,
    title: "Appointment Booking & Approval",
    description: "Schedule specialist visits that route straight to hospital staff for confirmation and OPD notes.",
    color: "from-green-500 to-emerald-500",
    bgColor: "bg-green-500/10",
  },
  {
    icon: ShieldCheck,
    title: "Separate Medical Staff Portal",
    description: "Dedicated clinical workspace with RBAC isolation for triage classification, dispatch, and ward control.",
    color: "from-emerald-500 to-teal-500",
    bgColor: "bg-emerald-500/10",
  },
  {
    icon: ClipboardList,
    title: "Prescriptions & Medicines",
    description: "Browse verified medicine stock, check digital prescriptions, and manage dosage schedules cleanly.",
    color: "from-cyan-500 to-blue-500",
    bgColor: "bg-cyan-500/10",
  },
  {
    icon: Droplets,
    title: "Blood Bank & Volunteer Donors",
    description: "Search local blood bank availability by group and connect with registered volunteer donors.",
    color: "from-rose-500 to-red-500",
    bgColor: "bg-rose-500/10",
  },
  {
    icon: Brain,
    title: "AI Symptom Checker",
    description: "Evaluate symptoms quickly to assess urgency level and locate the appropriate medical specialty.",
    color: "from-purple-500 to-pink-500",
    bgColor: "bg-purple-500/10",
  },
  {
    icon: Pill,
    title: "Health Records & Reminders",
    description: "Track vitals, store lab reports securely, and check off daily medication reminders in one view.",
    color: "from-amber-500 to-yellow-500",
    bgColor: "bg-amber-500/10",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

export function FeaturesSection() {
  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 grid-pattern opacity-50" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-red-500/5 rounded-full blur-3xl" />

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 mb-6"
          >
            <Heart className="w-4 h-4" />
            <span className="text-sm font-medium">Comprehensive Care Platform</span>
          </motion.div>

          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Everything You Need
            <br />
            <span className="text-gradient">In One Place</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Advanced features designed to save lives and provide comprehensive healthcare management
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={itemVariants}
              whileHover={{ y: -5, scale: 1.02 }}
              className="glass-card p-6 group cursor-pointer"
            >
              <div
                className={`w-12 h-12 rounded-xl ${feature.bgColor} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
              >
                <feature.icon
                  className={`w-6 h-6 bg-gradient-to-r ${feature.color} bg-clip-text`}
                  style={{
                    color: feature.color.includes("red")
                      ? "#ef4444"
                      : feature.color.includes("blue")
                      ? "#3b82f6"
                      : feature.color.includes("purple")
                      ? "#a855f7"
                      : feature.color.includes("green")
                      ? "#22c55e"
                      : feature.color.includes("rose")
                      ? "#f43f5e"
                      : feature.color.includes("indigo")
                      ? "#6366f1"
                      : feature.color.includes("amber")
                      ? "#f59e0b"
                      : feature.color.includes("teal")
                      ? "#14b8a6"
                      : feature.color.includes("slate")
                      ? "#64748b"
                      : feature.color.includes("orange")
                      ? "#f97316"
                      : feature.color.includes("pink")
                      ? "#ec4899"
                      : feature.color.includes("cyan")
                      ? "#06b6d4"
                      : "#fff",
                  }}
                />
              </div>
              <h3 className="text-lg font-semibold mb-2 group-hover:text-red-400 transition-colors">
                {feature.title}
              </h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}