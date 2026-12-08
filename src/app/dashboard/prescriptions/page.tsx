"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ClipboardList, Search, Loader2, Plus, Pill, Calendar, UserCheck, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function PrescriptionsPage() {
  const { token } = useAuthStore();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    doctorName: "",
    hospitalName: "",
    diagnosis: "",
    medicinesSummary: "",
    issuedDate: new Date().toISOString().split("T")[0],
    notes: "",
  });

  useEffect(() => {
    if (token) {
      fetchPrescriptions("");
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchPrescriptions = async (q = searchQuery) => {
    if (!token) return;
    setLoading(true);
    try {
      const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
      const res = await apiFetch(`/api/prescriptions${qs}`);
      if (res.ok && res.data.success) {
        setPrescriptions(res.data.prescriptions || []);
      } else if (res.error) {
        toast.error(res.error);
      }
    } catch {
      toast.error("Failed to fetch prescriptions");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const res = await apiFetch("/api/prescriptions", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      if (res.ok && res.data.success) {
        toast.success(`Prescription ${res.data.prescription.rxCode} saved!`);
        setShowAddForm(false);
        setFormData({
          doctorName: "",
          hospitalName: "",
          diagnosis: "",
          medicinesSummary: "",
          issuedDate: new Date().toISOString().split("T")[0],
          notes: "",
        });
        fetchPrescriptions("");
      } else {
        toast.error(res.error || "Failed to create prescription");
      }
    } catch {
      toast.error("Network error while saving prescription");
    }
  };

  if (!token) {
    return (
      <div className="glass-card p-10 text-center max-w-lg mx-auto my-8">
        <Lock className="w-12 h-12 mx-auto text-red-400 mb-3" />
        <h2 className="text-xl font-bold mb-2">Sign In Required for Prescriptions</h2>
        <p className="text-muted-foreground text-sm mb-5">
          Sign in with your patient or doctor account (`patient@demo.com` / `demo123`) to search and manage medical prescriptions.
        </p>
        <Link href="/login">
          <Button className="rounded-xl bg-gradient-to-r from-red-600 to-red-500">Sign In</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-1">Prescription Search &amp; Lookup</h1>
            <p className="text-muted-foreground">
              Search digital prescriptions by Rx ID, doctor name, diagnosis, or prescribed medicine
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchPrescriptions(searchQuery);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="RX-2026-101, Dr. Iyer, Ecosprin..."
                  className="w-64 pl-9 pr-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:border-red-500/50 focus:outline-none text-sm"
                />
              </div>
              <Button type="submit" variant="outline" className="rounded-xl">
                Search
              </Button>
            </form>
            <Button
              onClick={() => setShowAddForm(!showAddForm)}
              className="rounded-xl bg-gradient-to-r from-red-600 to-red-500 gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Prescription
            </Button>
          </div>
        </div>
      </motion.div>

      {showAddForm && (
        <form onSubmit={handleCreate} className="glass-card p-6 space-y-4">
          <h3 className="font-semibold text-lg">New Digital Prescription</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <input
              required
              placeholder="Doctor Name (e.g. Dr. A. Sharma)"
              value={formData.doctorName}
              onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />
            <input
              placeholder="Hospital / Clinic Name"
              value={formData.hospitalName}
              onChange={(e) => setFormData({ ...formData, hospitalName: e.target.value })}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />
            <input
              required
              placeholder="Diagnosis / Condition"
              value={formData.diagnosis}
              onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />
            <input
              type="date"
              value={formData.issuedDate}
              onChange={(e) => setFormData({ ...formData, issuedDate: e.target.value })}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />
          </div>
          <input
            required
            placeholder="Prescribed Medicines (comma separated, e.g. Dolo 650, Azithral 500)"
            value={formData.medicinesSummary}
            onChange={(e) => setFormData({ ...formData, medicinesSummary: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
          />
          <input
            placeholder="Instructions / Follow-up Notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
          />
          <div className="flex gap-2">
            <Button type="submit" className="rounded-xl bg-gradient-to-r from-red-600 to-red-500">
              Save Prescription
            </Button>
            <Button type="button" variant="outline" onClick={() => setShowAddForm(false)} className="rounded-xl">
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-red-400" />
        </div>
      ) : prescriptions.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <ClipboardList className="w-14 h-14 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold mb-1">No Prescriptions Matched</h3>
          <p className="text-muted-foreground text-sm">Try another Rx code, doctor, or add a prescription above.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {prescriptions.map((rx, i) => (
            <motion.div
              key={rx.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card p-6 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-xs font-semibold">
                    {rx.rxCode}
                  </span>
                  <h3 className="text-lg font-semibold mt-2">{rx.diagnosis}</h3>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5" />
                  {rx.issuedDate}
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <UserCheck className="w-4 h-4 text-blue-400" />
                <span>
                  {rx.doctorName} &bull; {rx.hospitalName}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                <div className="text-xs text-muted-foreground mb-2">Prescribed Medicines (click to check stock):</div>
                <div className="flex flex-wrap gap-2">
                  {(rx.medicinesList && rx.medicinesList.length > 0
                    ? rx.medicinesList
                    : [{ name: rx.medicinesSummary, dosage: "" }]
                  ).map((item: any, idx: number) => (
                    <Link
                      key={idx}
                      href={`/dashboard/medicines?q=${encodeURIComponent(item.name.split(" ")[0])}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-300 text-xs font-medium hover:bg-blue-500/25 transition-colors"
                    >
                      <Pill className="w-3 h-3" />
                      {item.name} {item.dosage ? `(${item.dosage})` : ""}
                    </Link>
                  ))}
                </div>
              </div>

              {rx.notes && <p className="text-xs text-muted-foreground">{rx.notes}</p>}
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
