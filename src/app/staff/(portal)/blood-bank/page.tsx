"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Droplets,
  Plus,
  Phone,
  CheckCircle2,
  XCircle,
  Loader2,
  Users,
  Building2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function StaffBloodBankPage() {
  const { token } = useAuthStore();
  const [requests, setRequests] = useState<any[]>([]);
  const [donors, setDonors] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [bloodBanks, setBloodBanks] = useState<any[]>([]);
  const [summary, setSummary] = useState({ openCount: 0, criticalCount: 0, fulfilledCount: 0 });
  const [selectedType, setSelectedType] = useState("All");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyKey, setBusyKey] = useState("");
  const [form, setForm] = useState({
    hospitalId: "",
    bloodType: "O-",
    unitsNeeded: "2",
    urgency: "urgent",
    notes: "",
  });

  const loadAll = useCallback(async () => {
    if (!token) return;
    try {
      const btParam = selectedType !== "All" ? `&bloodType=${encodeURIComponent(selectedType)}` : "";
      const [reqRes, donorRes, hospData, bankData] = await Promise.all([
        apiFetch(`/api/blood-requests?status=all${btParam}`),
        apiFetch(`/api/volunteer-donors${selectedType !== "All" ? `?bloodType=${encodeURIComponent(selectedType)}` : ""}`),
        fetch("/api/hospitals").then((r) => r.json()),
        fetch("/api/blood-banks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ latitude: 31.326, longitude: 75.5762, radius: "50000" }),
        }).then((r) => r.json()),
      ]);

      if (reqRes.ok && reqRes.data.success) {
        setRequests(reqRes.data.requests || []);
        if (reqRes.data.summary) setSummary(reqRes.data.summary);
      }
      if (donorRes.ok && donorRes.data.success) setDonors(donorRes.data.donors || []);
      const hospList = hospData.hospitals || [];
      setHospitals(hospList);
      if (hospList.length > 0) {
        setForm((prev) => ({ ...prev, hospitalId: prev.hospitalId || hospList[0].id }));
      }
      if (bankData.success) setBloodBanks(bankData.bloodBanks || []);
    } catch {
      toast.error("Failed to load blood bank console");
    } finally {
      setLoading(false);
    }
  }, [token, selectedType]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch("/api/blood-requests", {
        method: "POST",
        body: JSON.stringify({
          hospitalId: form.hospitalId,
          bloodType: form.bloodType,
          unitsNeeded: Number(form.unitsNeeded) || 1,
          urgency: form.urgency,
          notes: form.notes,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success("Urgent hospital blood request posted");
        setForm((prev) => ({ ...prev, notes: "" }));
        await loadAll();
      } else {
        toast.error(res.error || "Could not post blood request");
      }
    } catch {
      toast.error("Failed to create blood request");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestStatus = async (id: string, status: "fulfilled" | "cancelled" | "open") => {
    setBusyKey(`req-${id}`);
    try {
      const res = await apiFetch("/api/blood-requests", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      if (res.ok && res.data.success) {
        toast.success(`Blood request marked ${status}`);
        await loadAll();
      } else {
        toast.error(res.error || "Failed to update blood request");
      }
    } catch {
      toast.error("Failed to update blood request");
    } finally {
      setBusyKey("");
    }
  };

  const handleDonorUpdate = async (donor: any, payload: Record<string, any>, msg: string) => {
    setBusyKey(`donor-${donor.id}`);
    try {
      const res = await apiFetch("/api/volunteer-donors", {
        method: "PATCH",
        body: JSON.stringify({ id: donor.id, ...payload }),
      });
      if (res.ok && res.data.success) {
        toast.success(msg);
        await loadAll();
      } else {
        toast.error(res.error || "Could not update donor");
      }
    } catch {
      toast.error("Failed to update donor");
    } finally {
      setBusyKey("");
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
      <div className="glass-card p-6 border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Droplets className="w-6 h-6 text-rose-400" />
            Staff Blood Bank &amp; Donor Coordination
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Post urgent hospital blood requirements (live on Patient Portal), coordinate volunteer donors, and check nearby stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["All", ...BLOOD_TYPES].map((bt) => (
            <button
              key={bt}
              onClick={() => setSelectedType(bt)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                selectedType === bt
                  ? "bg-rose-600 text-white border-rose-600"
                  : "bg-white/5 text-muted-foreground border-white/10 hover:text-foreground"
              }`}
            >
              {bt}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <span className="text-xs text-muted-foreground">Open Blood Requests</span>
          <div className="text-2xl font-bold mt-1 text-rose-400">{summary.openCount}</div>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-muted-foreground">Critical Requests</span>
          <div className="text-2xl font-bold mt-1 text-red-400">{summary.criticalCount}</div>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-muted-foreground">Fulfilled Units</span>
          <div className="text-2xl font-bold mt-1 text-emerald-400">{summary.fulfilledCount}</div>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-muted-foreground">Available Donors</span>
          <div className="text-2xl font-bold mt-1">
            {donors.filter((d) => d.isAvailable).length} / {donors.length}
          </div>
        </div>
      </div>

      <form onSubmit={handleCreateRequest} className="glass-card p-6 grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="text-xs text-muted-foreground">Requesting Hospital</label>
          <select
            value={form.hospitalId}
            onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}
            className="mt-1 w-full h-9 px-3 rounded-md bg-background border border-white/15 text-xs"
          >
            {hospitals.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-muted-foreground">Blood Group</label>
          <select
            value={form.bloodType}
            onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
            className="mt-1 w-full h-9 px-3 rounded-md bg-background border border-white/15 text-xs"
          >
            {BLOOD_TYPES.map((bt) => (
              <option key={bt} value={bt}>
                {bt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-muted-foreground">Units &amp; Urgency</label>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            <Input
              type="number"
              min={1}
              max={20}
              value={form.unitsNeeded}
              onChange={(e) => setForm({ ...form, unitsNeeded: e.target.value })}
              className="h-9 text-xs bg-background border-white/15"
            />
            <select
              value={form.urgency}
              onChange={(e) => setForm({ ...form, urgency: e.target.value })}
              className="h-9 px-2 rounded-md bg-background border border-white/15 text-xs"
            >
              <option value="critical">Critical</option>
              <option value="urgent">Urgent</option>
              <option value="normal">Normal</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-muted-foreground">Clinical Note</label>
          <Input
            placeholder="Trauma bay / OT..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="mt-1 h-9 text-xs bg-background border-white/15"
          />
        </div>

        <Button type="submit" disabled={submitting} className="h-9 rounded-lg bg-rose-600 hover:bg-rose-500 text-white gap-1.5">
          <Plus className="w-4 h-4" />
          Post Request
        </Button>
      </form>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-400" />
            Hospital Blood Requests ({requests.length})
          </h2>
          {requests.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No matching hospital blood requests.</p>
          ) : (
            <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
              {requests.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-xs font-bold">
                        {r.bloodType} • {r.unitsNeeded} units
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-[11px] uppercase">
                        {r.urgency} • {r.status}
                      </span>
                    </div>
                    <p className="font-semibold text-sm mt-1">{r.hospital}</p>
                    {r.notes && <p className="text-xs text-muted-foreground">{r.notes}</p>}
                  </div>
                  {r.status === "open" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        disabled={busyKey === `req-${r.id}`}
                        onClick={() => handleRequestStatus(r.id, "fulfilled")}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Fulfill
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyKey === `req-${r.id}`}
                        onClick={() => handleRequestStatus(r.id, "cancelled")}
                        className="rounded-lg border-red-500/30 text-red-400"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-6 space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            Registered Volunteer Donors ({donors.length})
          </h2>
          <div className="space-y-2 max-h-[430px] overflow-y-auto pr-1">
            {donors.map((d) => (
              <div key={d.id} className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 font-bold text-sm flex items-center justify-center">
                    {d.bloodType}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{d.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.phone} • {d.city} • {d.totalDonations} donations
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <a href={`tel:${d.phone}`}>
                    <Button size="sm" variant="outline" className="rounded-lg h-8 px-2.5">
                      <Phone className="w-3.5 h-3.5" />
                    </Button>
                  </a>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyKey === `donor-${d.id}`}
                    onClick={() =>
                      handleDonorUpdate(d, { action: "record_donation" }, `Recorded donation for ${d.name}`)
                    }
                    className="rounded-lg h-8 text-xs text-emerald-400 border-emerald-500/30"
                  >
                    +1 Donated
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyKey === `donor-${d.id}`}
                    onClick={() =>
                      handleDonorUpdate(d, { isAvailable: !d.isAvailable }, "Updated donor availability")
                    }
                    className="rounded-lg h-8 text-xs"
                  >
                    {d.isAvailable ? "Active" : "Paused"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-6 space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Building2 className="w-5 h-5 text-blue-400" />
          Nearby Blood Bank Stock ({bloodBanks.length})
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {bloodBanks.map((bank) => (
            <div key={bank.id} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex justify-between items-start gap-2">
                <p className="font-semibold text-sm">{bank.name}</p>
                <span className="text-[11px] text-blue-300">{bank.distance} km</span>
              </div>
              <p className="text-xs text-muted-foreground">{bank.address}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {(bank.availability || []).slice(0, 6).map((slot: any) => (
                  <span
                    key={slot.type}
                    className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px]"
                  >
                    {slot.type}: {slot.quantity}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
