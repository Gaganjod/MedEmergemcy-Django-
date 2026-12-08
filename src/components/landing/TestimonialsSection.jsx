"use client";

import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";

const testimonials = [
  {
    name: "Sarah Johnson",
    role: "Cardiac Care Patient",
    metric: "6 min arrival",
    text: "When my chest pain escalated, one tap sent my GPS location and medical summary straight to the receiving ER. The ambulance arrived in six minutes.",
  },
  {
    name: "Dr. Rajesh Kumar",
    role: "Emergency Medicine Lead",
    metric: "Pre-arrival triage",
    text: "Receiving structured symptoms, allergies, and blood group before the ambulance pulls into the trauma bay completely transforms emergency readiness.",
  },
  {
    name: "Priya Sharma",
    role: "Family Caregiver",
    metric: "24/7 monitoring",
    text: "Managing my father's daily medication schedule, prescriptions, and emergency SOS contact in one calm interface gives our family real peace of mind.",
  },
];

export function TestimonialsSection() {
  return (
    <section className="py-24 border-t border-border/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-14">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3">
            Field Outcomes
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            Trusted by patients and clinicians.
          </h2>
          <p className="text-muted-foreground">
            Built with emergency physicians and families to stay calm, clear, and dependable under pressure.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((item, index) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.35, delay: index * 0.06 }}
              className="clinical-surface p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-secondary border border-border text-muted-foreground">
                    {item.metric}
                  </span>
                </div>

                <Quote className="w-5 h-5 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-foreground/90 leading-relaxed mb-6">
                  &ldquo;{item.text}&rdquo;
                </p>
              </div>

              <div className="pt-4 border-t border-border/70 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-bold">
                  {item.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
