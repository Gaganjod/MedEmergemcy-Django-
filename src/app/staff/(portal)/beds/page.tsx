"use client";

import { useState, useEffect, useCallback } from "react";
import { BedDouble, Building2, CheckCircle2, IndianRupee, Loader2, Pencil, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import type { BedBooking, Hospital, WardRates } from "@/lib/types";
import { toast } from "sonner";

const DEFAULT_RATES: WardRates = {
  general: 1500,
  oxygen: 3000,
  emergency: 4500,
  icu: 8000,
};

const formatInr = (value?: number | null): string =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.max(0, Math.round(value ?? 0)));

const normalizeRates = (h?: Partial<Hospital>): WardRates => ({
  general: h?.wardRates?.general ?? DEFAULT_RATES.general,
  oxygen: h?.wardRates?.oxygen ?? DEFAULT_RATES.oxygen,
  emergency: h?.wardRates?.emergency ?? DEFAULT_RATES.emergency,
  icu: h?.wardRates?.icu ?? DEFAULT_RATES.icu,
});

export default function StaffBedsPage() {
  const { token } = useAuthStore();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [bookings, setBookings] = useState<BedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingHospitalId, setEditingHospitalId] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState<WardRates>(DEFAULT_RATES);
  const [savingRates, setSavingRates] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [hRes, bRes] = await Promise.all([
        fetch("/api/hospitals").then((r) => r.json()),
        apiFetch("/api/bed-bookings"),
      ]);
      setHospitals(hRes.hospitals || []);
      if (bRes.ok && bRes.data.success) setBookings(bRes.data.bookings || []);
    } catch {
      // retry silently
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const startEditRates = (hospital: Hospital) => {
    setEditingHospitalId(hospital.id);
    setRateDraft(normalizeRates(hospital));
  };

  const saveHospitalRates = async (hospitalId: string) => {
    setSavingRates(true);
    try {
      const res = await apiFetch("/api/hospitals", {
        method: "PATCH",
        body: JSON.stringify({ id: hospitalId, wardRates: rateDraft }),
      });
      if (res.ok && res.data.hospital) {
        toast.success("Daily ward tariffs updated");
        setEditingHospitalId(null);
        await loadData();
      } else {
        toast.error(res.error || "Could not update hospital tariffs");
      }
    } catch {
      toast.error("Failed to save hospital tariffs");
    } finally {
      setSavingRates(false);
    }
  };

  const updateBooking = async (id: string, status: "admitted" | "cancelled") => {
    setBusyId(id);
    try {
      const res = await apiFetch("/api/bed-bookings", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      if (res.ok && res.data.success) {
        toast.success(`Bed booking marked ${status}`);
        await loadData();
      } else {
        toast.error(res.error || "Could not update bed booking");
      }
    } catch {
      toast.error("Failed to update bed booking");
    } finally {
      setBusyId(null);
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
        <h1 className="text-2xl font-bold">Hospital Beds &amp; Ward Reservations</h1>
        <p className="text-sm text-muted-foreground">
          Monitor live bed capacity, manage per-ward daily tariffs, and admit or release patient reservations.
        </p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hospitals.map((h) => {
          const rates = normalizeRates(h);
          const isEditing = editingHospitalId === h.id;
          return (
            <div key={h.id} className="glass-card p-4 space-y-2.5 border border-white/10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-sm flex items-center gap-2 min-w-0 truncate">
                  <Building2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span className="truncate">{h.name}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => (isEditing ? setEditingHospitalId(null) : startEditRates(h))}
                  className="text-[11px] inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="w-3 h-3" />
                  {isEditing ? "Close" : "Rates"}
                </button>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-1">{h.address}</p>

              {isEditing ? (
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {(["general", "oxygen", "emergency", "icu"] as const).map((ward) => (
                      <label key={ward} className="block">
                        <span className="text-[10px] uppercase text-muted-foreground">{ward} (&#8377;/day)</span>
                        <input
                          type="number"
                          min={0}
                          max={200000}
                          value={rateDraft[ward]}
                          onChange={(e) =>
                            setRateDraft((prev) => ({ ...prev, [ward]: Math.max(0, Number(e.target.value) || 0) }))
                          }
                          className="mt-0.5 w-full px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-xs tabular-nums"
                        />
                      </label>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    disabled={savingRates}
                    onClick={() => saveHospitalRates(h.id)}
                    className="w-full h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white"
                  >
                    {savingRates ? "Saving..." : "Save Ward Tariffs"}
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-1 text-[11px] pt-1">
                  <div className="px-1.5 py-1 rounded bg-white/5 text-center tabular-nums">
                    <span className="block text-[9px] text-muted-foreground">GEN</span>
                    &#8377;{formatInr(rates.general)}
                  </div>
                  <div className="px-1.5 py-1 rounded bg-white/5 text-center tabular-nums">
                    <span className="block text-[9px] text-muted-foreground">O2</span>
                    &#8377;{formatInr(rates.oxygen)}
                  </div>
                  <div className="px-1.5 py-1 rounded bg-white/5 text-center tabular-nums">
                    <span className="block text-[9px] text-muted-foreground">ER</span>
                    &#8377;{formatInr(rates.emergency)}
                  </div>
                  <div className="px-1.5 py-1 rounded bg-white/5 text-center tabular-nums">
                    <span className="block text-[9px] text-muted-foreground">ICU</span>
                    &#8377;{formatInr(rates.icu)}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                <span className="flex items-center gap-1 text-blue-300 font-semibold">
                  <BedDouble className="w-3.5 h-3.5" />
                  {h.availableBeds} / {h.totalBeds} available
                </span>
                <span className="text-muted-foreground">{h.occupiedBeds} occupied</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="glass-card p-6 space-y-4">
        <h2 className="text-lg font-semibold">Patient Bed Reservations</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bed reservations yet.</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-semibold uppercase text-emerald-400">
                    {b.bookingCode} • {b.status}
                  </span>
                  <h3 className="font-semibold">
                    {b.patientName} ({b.wardLabel || b.wardType})
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {b.hospitalName} • {b.patientPhone} • Admission: {b.admissionDate}
                  </p>
                  <p className="text-xs text-emerald-300 font-medium mt-1 flex items-center gap-1 tabular-nums">
                    <IndianRupee className="w-3 h-3" />
                    &#8377;{formatInr(b.dailyRateInr ?? 1500)}/day &bull; {b.estimatedDays ?? 1}{" "}
                    {(b.estimatedDays ?? 1) === 1 ? "day" : "days"} &bull; Est. &#8377;
                    {formatInr(b.totalEstimatedInr ?? b.dailyRateInr ?? 1500)}
                  </p>
                </div>

                {b.status === "reserved" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={busyId === b.id}
                      onClick={() => updateBooking(b.id, "admitted")}
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Admit Patient
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === b.id}
                      onClick={() => updateBooking(b.id, "cancelled")}
                      className="rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      Release Bed
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
