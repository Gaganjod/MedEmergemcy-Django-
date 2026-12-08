"use client";

import { useState, useEffect, useCallback } from "react";
import { Pill, Plus, ClipboardList, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function StaffMedicinesPage() {
  const { token } = useAuthStore();
  const [medicines, setMedicines] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    name: "",
    genericName: "",
    category: "Pain Relief",
    dosage: "",
    priceInr: "50",
    stockQty: "100",
  });

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [mData, rxRes] = await Promise.all([
        fetch("/api/medicines").then((r) => r.json()),
        apiFetch("/api/prescriptions"),
      ]);
      if (mData.success) setMedicines(mData.medicines || []);
      if (rxRes.ok && rxRes.data.success) setPrescriptions(rxRes.data.prescriptions || []);
    } catch {
      // ignore error
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await apiFetch("/api/medicines", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          genericName: form.genericName || form.name,
          category: form.category,
          dosage: form.dosage || "Standard",
          priceInr: Number(form.priceInr) || 0,
          stockQty: Number(form.stockQty) || 50,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success(`Added ${form.name} to pharmacy inventory`);
        setForm({ name: "", genericName: "", category: "Pain Relief", dosage: "", priceInr: "50", stockQty: "100" });
        await loadData();
      } else {
        toast.error(res.error || "Could not add medicine");
      }
    } catch {
      toast.error("Failed to add medicine");
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 border border-emerald-500/20">
        <h1 className="text-2xl font-bold">Hospital Pharmacy &amp; Patient Prescriptions</h1>
        <p className="text-sm text-muted-foreground">
          Add authorized medicines to inventory and view patient prescriptions across clinics.
        </p>
      </div>

      <form onSubmit={handleAddMedicine} className="glass-card p-6 grid sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
        <div>
          <label className="text-xs text-muted-foreground">Medicine Name</label>
          <Input
            required
            placeholder="Azithral 500"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 h-9 bg-background border-white/15"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Generic Name</label>
          <Input
            placeholder="Azithromycin 500mg"
            value={form.genericName}
            onChange={(e) => setForm({ ...form, genericName: e.target.value })}
            className="mt-1 h-9 bg-background border-white/15"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Category</label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="mt-1 w-full h-9 px-2 rounded-md bg-background border border-white/15 text-xs"
          >
            {["Pain Relief", "Cardiac", "Antibiotic", "Diabetes", "Respiratory", "First Aid"].map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Dosage</label>
          <Input
            placeholder="500 mg Tablet"
            value={form.dosage}
            onChange={(e) => setForm({ ...form, dosage: e.target.value })}
            className="mt-1 h-9 bg-background border-white/15"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Price (INR)</label>
          <Input
            type="number"
            value={form.priceInr}
            onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
            className="mt-1 h-9 bg-background border-white/15"
          />
        </div>
        <Button type="submit" disabled={adding} className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5">
          <Plus className="w-4 h-4" />
          Add Medicine
        </Button>
      </form>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Pill className="w-5 h-5 text-emerald-400" />
            Medicine Inventory ({medicines.length})
          </h2>
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {medicines.map((med) => (
              <div key={med.id} className="p-3 rounded-xl bg-white/5 flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold">{med.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {med.genericName} • {med.category} • {med.dosage}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold">&#8377;{med.priceInr}</p>
                  <p className="text-emerald-400">Stock: {med.stockQty}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-400" />
            Hospital Prescriptions ({prescriptions.length})
          </h2>
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {prescriptions.map((rx) => (
              <div key={rx.id} className="p-3 rounded-xl bg-white/5 text-sm space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-xs text-blue-300">{rx.rxCode}</span>
                  <span className="text-xs text-muted-foreground">{rx.issuedDate}</span>
                </div>
                <p className="font-semibold">
                  {rx.patientName || "Patient"} &mdash; {rx.diagnosis}
                </p>
                <p className="text-xs text-muted-foreground">
                  {rx.doctorName} • {rx.medicinesSummary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
