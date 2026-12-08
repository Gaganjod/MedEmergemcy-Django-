"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Stethoscope, Clock, Building2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SpecialistsPage() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDoctors("All");
  }, []);

  const fetchDoctors = async (spec: string) => {
    setLoading(true);
    try {
      const qs = spec && spec !== "All" ? `?specialty=${encodeURIComponent(spec)}` : "";
      const res = await fetch(`/api/doctors${qs}`);
      const data = await res.json();
      if (data.success) {
        setDoctors(data.doctors || []);
        setSpecialties(data.specialties || []);
      }
    } catch (err) {
      console.error("Failed to fetch doctors:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (spec: string) => {
    setSelectedSpecialty(spec);
    fetchDoctors(spec);
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-2xl font-bold mb-1">Specialist care, organized for speed</h1>
            <p className="text-muted-foreground">
              Find the right care path quickly, then book an appointment and follow your queue status with updates
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/dashboard/appointments">
              <Button className="rounded-xl bg-gradient-to-r from-red-600 to-red-500">
                Book Appointment
              </Button>
            </Link>
            <Link href="/dashboard/medicines">
              <Button variant="outline" className="rounded-xl">
                Browse medicines
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {["All", ...specialties].map((spec) => (
            <button
              key={spec}
              onClick={() => handleSelect(spec)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                selectedSpecialty === spec
                  ? "bg-red-500 text-white"
                  : "bg-white/5 text-muted-foreground hover:text-foreground border border-white/10"
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      </motion.div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-red-400" />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {doctors.map((doc, i) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{doc.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {doc.specialty} &bull; {doc.experienceYears} yrs exp
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Building2 className="w-3.5 h-3.5" />
                    {doc.hospitalName}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium">
                  {doc.availabilityStatus}
                </span>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Queue #{doc.queueCount}
                  </span>
                  <span className="font-semibold text-foreground">&#8377;{doc.consultationFee}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
