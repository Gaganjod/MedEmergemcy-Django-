"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar, Pill, Stethoscope } from "lucide-react";

const SPECIALTIES = [
  "All",
  "General Physician",
  "Cardiology",
  "Orthopedics",
  "Dermatology",
  "Pediatrics",
  "Mental Wellness",
];

const FALLBACK_DOCTORS = [
  {
    id: "1",
    name: "Dr. A. Sharma",
    specialty: "General Physician",
    availabilityStatus: "Next available",
    hospitalName: "NHS Hospital (Super Speciality)",
    consultationFee: 400,
    experienceYears: 11,
  },
  {
    id: "2",
    name: "Dr. R. Mehta",
    specialty: "Dermatology",
    availabilityStatus: "Queue updates",
    hospitalName: "SGL Charitable Hospital",
    consultationFee: 600,
    experienceYears: 9,
  },
  {
    id: "3",
    name: "Dr. S. Iyer",
    specialty: "Cardiology",
    availabilityStatus: "Follow-ups",
    hospitalName: "Patel Hospital, Jalandhar",
    consultationFee: 900,
    experienceYears: 15,
  },
];

export function SpecialistCareSection() {
  const [selectedSpecialty, setSelectedSpecialty] = useState("All");
  const [doctors, setDoctors] = useState(FALLBACK_DOCTORS);

  useEffect(() => {
    const qs =
      selectedSpecialty && selectedSpecialty !== "All"
        ? `?specialty=${encodeURIComponent(selectedSpecialty)}`
        : "";
    fetch(`/api/doctors${qs}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.doctors) && data.doctors.length > 0) {
          setDoctors(data.doctors.slice(0, 3));
        }
      })
      .catch(() => {});
  }, [selectedSpecialty]);

  return (
    <section className="py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
              Specialist Directory
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Specialist care, organized for speed.
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Filter by medical department, review verified availability, and book an appointment with live queue visibility.
            </p>

            <div className="flex flex-wrap gap-2 pt-2">
              {SPECIALTIES.map((spec) => {
                const active = selectedSpecialty === spec;
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => setSelectedSpecialty(spec)}
                    className={`relative px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "border-emerald-500/40 text-emerald-300 bg-emerald-500/10"
                        : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/50"
                    }`}
                  >
                    {spec}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <Link href="/dashboard/specialists">
                <Button className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white gap-2">
                  <Calendar className="w-4 h-4" />
                  Book Specialist
                </Button>
              </Link>
              <Link href="/dashboard/medicines">
                <Button variant="outline" className="rounded-xl gap-2">
                  <Pill className="w-4 h-4" />
                  Medicine Catalog
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {doctors.map((doc, idx) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                className="clinical-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-foreground/20 transition-colors"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-base">{doc.name}</h3>
                      <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-[11px] font-medium text-muted-foreground">
                        {doc.specialty}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {doc.hospitalName || "Partner Care Network"}
                      {doc.experienceYears ? ` • ${doc.experienceYears} yrs exp` : ""}
                      {doc.consultationFee ? ` • ₹${doc.consultationFee} OPD` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    {doc.availabilityStatus}
                  </span>
                  <Link href="/dashboard/appointments">
                    <Button size="sm" variant="ghost" className="gap-1">
                      Book
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
