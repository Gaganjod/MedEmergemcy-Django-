"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Calendar, Pill } from "lucide-react";

const SPECIALTIES = [
  "All",
  "General Physician",
  "Cardiology",
  "Orthopedics",
  "Dermatology",
  "Pediatrics",
  "Mental Wellness",
];

export function SpecialistCareSection() {
  const [selectedSpecialty, setSelectedSpecialty] = useState("All");
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    let active = true;
    const qs =
      selectedSpecialty && selectedSpecialty !== "All"
        ? `?specialty=${encodeURIComponent(selectedSpecialty)}`
        : "";
    fetch(`/api/doctors${qs}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.success && Array.isArray(data.doctors)) {
          setDoctors(data.doctors.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedSpecialty]);

  return (
    <section className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="font-mono text-xs uppercase tracking-widest text-primary">
              Specialist Directory
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Filter verified doctors by department
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Browse active OPD consultants, review hospital affiliations and fee tariffs, and submit appointment requests that route directly to hospital staff for confirmation.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {SPECIALTIES.map((spec) => {
                const active = selectedSpecialty === spec;
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => setSelectedSpecialty(spec)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:text-foreground hover:bg-secondary"
                    }`}
                  >
                    {spec}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-3">
              <Link href="/dashboard/specialists">
                <Button className="rounded-lg gap-2">
                  <Calendar className="w-4 h-4" />
                  All Specialists
                </Button>
              </Link>
              <Link href="/dashboard/medicines">
                <Button variant="outline" className="rounded-lg gap-2">
                  <Pill className="w-4 h-4" />
                  Medicine Directory
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 clinical-surface divide-y divide-border overflow-hidden">
            {doctors.length > 0 ? (
              doctors.map((doc) => (
                <div
                  key={doc.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-base">{doc.name}</h3>
                      <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-[11px] font-medium text-muted-foreground">
                        {doc.specialty}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {doc.hospitalName || "Partner Care Network"}
                      {doc.experienceYears ? ` | ${doc.experienceYears} yrs experience` : ""}
                      {doc.consultationFee ? ` | ₹${doc.consultationFee} consultation` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-secondary border border-border text-primary font-medium">
                      {doc.availabilityStatus}
                    </span>
                    <Link href="/dashboard/appointments">
                      <Button size="sm" variant="outline" className="rounded-md text-xs">
                        Book Visit
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Loading specialist roster from hospital directory...
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
