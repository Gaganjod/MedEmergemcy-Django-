"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const SPECIALTIES = [
  "General Physician",
  "Pediatrics",
  "Dermatology",
  "Cardiology",
  "Orthopedics",
  "Mental Wellness",
];

const FALLBACK_DOCTORS = [
  { id: "1", name: "Dr. A. Sharma", specialty: "General Physician", availabilityStatus: "Next available" },
  { id: "2", name: "Dr. R. Mehta", specialty: "Dermatology", availabilityStatus: "Queue updates" },
  { id: "3", name: "Dr. S. Iyer", specialty: "Cardiology", availabilityStatus: "Follow-ups" },
];

export function SpecialistCareSection() {
  const [selectedSpecialty, setSelectedSpecialty] = useState("");
  const [doctors, setDoctors] = useState(FALLBACK_DOCTORS);

  useEffect(() => {
    const qs = selectedSpecialty ? `?specialty=${encodeURIComponent(selectedSpecialty)}` : "";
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
    <section className="py-20 relative">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Specialist care, organized for speed
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Find the right care path quickly, then book an appointment and follow your queue status with updates.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-7">
            {SPECIALTIES.map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setSelectedSpecialty(selectedSpecialty === spec ? "" : spec)}
                className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                  selectedSpecialty === spec
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "glass-card text-foreground hover:border-emerald-500/40"
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-3xl mx-auto space-y-4">
          {doctors.map((doc) => (
            <div
              key={doc.id}
              className="glass-card p-5 flex items-center justify-between gap-4"
            >
              <div>
                <h3 className="font-semibold text-base">{doc.name}</h3>
                <p className="text-sm text-muted-foreground">{doc.specialty}</p>
              </div>
              <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/5 border border-white/10">
                {doc.availabilityStatus}
              </span>
            </div>
          ))}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/dashboard">
              <Button className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-5">
                Open patient dashboard
              </Button>
            </Link>
            <Link href="/dashboard/medicines">
              <Button variant="outline" className="rounded-xl px-5">
                Browse medicines
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
