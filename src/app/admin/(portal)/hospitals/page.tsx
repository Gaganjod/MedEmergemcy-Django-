"use client";

import { useState, useEffect, useCallback } from "react";
import { Building2, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function AdminHospitalsPage() {
  const { token } = useAuthStore();
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    latitude: "31.3260",
    longitude: "75.5762",
    availableBeds: "25",
    totalBeds: "100",
  });

  const loadHospitals = useCallback(async () => {
    try {
      const res = await fetch("/api/hospitals");
      const data = await res.json();
      setHospitals(data.hospitals || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHospitals();
  }, [loadHospitals]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const res = await apiFetch("/api/hospitals", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          address: form.address,
          phone: form.phone,
          email: form.email || "emergency@hospital.org",
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          availableBeds: Number(form.availableBeds),
          totalBeds: Number(form.totalBeds),
          ambulanceCount: 2,
          rating: 4.5,
          waitTime: 10,
          specializations: ["Emergency Medicine", "General Medicine"],
        }),
      });
      if (res.ok && res.data.hospital) {
        toast.success(`Added ${res.data.hospital.name}`);
        setShowAdd(false);
        await loadHospitals();
      } else {
        toast.error(res.error || "Could not create hospital");
      }
    } finally {
      setSaving(false);
    }
  };

  const adjustBeds = async (h: any, delta: number) => {
    const nextAvail = Math.max(0, Math.min(h.totalBeds, h.availableBeds + delta));
    const res = await apiFetch("/api/hospitals", {
      method: "PATCH",
      body: JSON.stringify({ id: h.id, availableBeds: nextAvail }),
    });
    if (res.ok) {
      toast.success(`Updated open beds for ${h.name}`);
      await loadHospitals();
    } else {
      toast.error(res.error || "Failed to adjust bed count");
    }
  };

  return (
    <div className="space-y-6">
      <div className="clinical-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Hospital Network Administration
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Register partner hospitals, monitor ward capacities, and maintain emergency bed totals.
          </p>
        </div>
        <Button onClick={() => setShowAdd((p) => !p)} className="rounded-lg gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          {showAdd ? "Close Form" : "Register Hospital"}
        </Button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="clinical-surface p-6 space-y-4">
          <h2 className="text-base font-bold">Register Partner Hospital</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Hospital Name *</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="City Trauma Hospital" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Address *</Label>
              <Input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="GT Road, Jalandhar" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Phone *</Label>
              <Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91-181-222-0000" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Contact Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="er@hospital.in" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Latitude *</Label>
              <Input type="number" step="any" required value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Longitude *</Label>
              <Input type="number" step="any" required value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Open Beds *</Label>
              <Input type="number" required value={form.availableBeds} onChange={(e) => setForm({ ...form, availableBeds: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Total Beds *</Label>
              <Input type="number" required value={form.totalBeds} onChange={(e) => setForm({ ...form, totalBeds: e.target.value })} />
            </div>
          </div>
          <Button type="submit" disabled={saving} className="rounded-lg">
            {saving ? "Saving..." : "Save Hospital"}
          </Button>
        </form>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {hospitals.map((h) => (
            <div key={h.id} className="clinical-surface p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold">{h.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{h.address}</p>
                  <p className="font-mono text-xs text-muted-foreground mt-1">{h.phone}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-lg font-bold text-primary">
                    {h.availableBeds} / {h.totalBeds}
                  </div>
                  <div className="text-[11px] text-muted-foreground">beds free</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border text-xs">
                <span className="text-muted-foreground">
                  Starting tariff: ₹{h.startingBedPriceInr ?? 1500}/day
                </span>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => void adjustBeds(h, -1)} className="h-7 px-2.5 text-xs">
                    -1 Bed
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void adjustBeds(h, 1)} className="h-7 px-2.5 text-xs">
                    +1 Bed
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
