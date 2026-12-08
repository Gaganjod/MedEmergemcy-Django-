"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Ambulance,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
  Navigation,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const PRIORITY_STYLES: Record<string, string> = {
  critical: "bg-red-500/20 text-red-400 border-red-500/40",
  high: "bg-orange-500/20 text-orange-400 border-orange-500/40",
  medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  low: "bg-blue-500/20 text-blue-300 border-blue-500/40",
};

export default function StaffEmergenciesPage() {
  const { token, user } = useAuthStore();
  const [queue, setQueue] = useState<any[]>([]);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalActive: 0,
    pendingCount: 0,
    criticalCount: 0,
    arrivedCount: 0,
    inTransitCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [dispatchForm, setDispatchForm] = useState<Record<string, { ambulance?: string; hospitalId?: string; eta?: string; notes?: string }>>({});

  const fetchQueue = useCallback(async () => {
    if (!token) return;
    try {
      const qs = statusFilter !== "all" ? `?status=${encodeURIComponent(statusFilter)}` : "";
      const res = await apiFetch(`/api/emergency/queue${qs}`);
      if (res.ok && res.data.success) {
        setQueue(res.data.queue || []);
        setAmbulances(res.data.ambulances || []);
        setHospitals(res.data.hospitals || []);
        setSummary(res.data.summary || summary);
      }
    } catch {
      // retry next poll
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    fetchQueue();
    const timer = setInterval(fetchQueue, 4000);
    return () => clearInterval(timer);
  }, [fetchQueue]);

  const updateEmergency = async (id: string, payload: Record<string, any>, successMsg: string) => {
    setUpdatingId(id);
    try {
      const res = await apiFetch("/api/emergency/queue", {
        method: "PATCH",
        body: JSON.stringify({ id, ...payload }),
      });
      if (res.ok && res.data.success) {
        toast.success(successMsg);
        await fetchQueue();
      } else {
        toast.error(res.error || "Could not update emergency request");
      }
    } catch {
      toast.error("Failed to contact dispatch server");
    } finally {
      setUpdatingId(null);
    }
  };

  const getDraft = (item: any) => {
    const existing = dispatchForm[item.id] || {};
    const defaultAmb =
      item.assignedAmbulanceId ||
      ambulances.find((a) => a.status === "available")?.vehicleNumber ||
      ambulances[0]?.vehicleNumber ||
      "";
    const defaultHospitalId =
      existing.hospitalId ||
      item.assignedHospitalId?.id ||
      hospitals[0]?.id ||
      "";
    return {
      ambulance: existing.ambulance ?? defaultAmb,
      hospitalId: defaultHospitalId,
      eta: existing.eta ?? String(item.estimatedArrival ?? 8),
      notes: existing.notes ?? item.triageNotes ?? "",
    };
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
          <h1 className="text-2xl font-bold">Ambulance Dispatch &amp; ER Queue</h1>
          <p className="text-sm text-muted-foreground">
            Approve patient SOS requests, assign an ambulance &amp; hospital, and stream real-time arrival updates to the patient.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { key: "all", label: "All Cases" },
            { key: "pending", label: `Pending Approval (${summary.pendingCount || 0})` },
            { key: "ambulance_dispatched", label: "Dispatched" },
            { key: "in_transit", label: "En Route" },
            { key: "arrived", label: "Arrived" },
            { key: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                statusFilter === tab.key
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white/5 text-muted-foreground border-white/10 hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <span className="text-xs text-muted-foreground">Active Queue</span>
          <div className="text-2xl font-bold mt-1">{summary.totalActive}</div>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-amber-300">Pending Dispatch</span>
          <div className="text-2xl font-bold mt-1 text-amber-300">{summary.pendingCount || 0}</div>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-red-400">Critical Priority</span>
          <div className="text-2xl font-bold mt-1 text-red-400">{summary.criticalCount}</div>
        </div>
        <div className="glass-card p-4">
          <span className="text-xs text-emerald-400">En Route / Arrived</span>
          <div className="text-2xl font-bold mt-1 text-emerald-400">
            {(summary.inTransitCount || 0) + (summary.arrivedCount || 0)}
          </div>
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Clock className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-semibold">No Emergency Cases Matching Filter</p>
          <p className="text-sm text-muted-foreground mt-1">
            New patient SOS requests appear here automatically within seconds.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item) => {
            const draft = getDraft(item);
            const isBusy = updatingId === item.id;
            return (
              <div key={item.id} className="glass-card p-5 space-y-4 border border-white/10">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.queuePosition && (
                        <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-bold">
                          Queue #{item.queuePosition}
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold uppercase ${
                          PRIORITY_STYLES[item.priority] || PRIORITY_STYLES.medium
                        }`}
                      >
                        {item.priority}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          item.status === "pending"
                            ? "bg-amber-500/20 text-amber-300"
                            : item.status === "cancelled"
                            ? "bg-red-500/20 text-red-400"
                            : "bg-emerald-500/20 text-emerald-400"
                        }`}
                      >
                        {item.status.replaceAll("_", " ")}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold">
                      {item.patientName} &mdash; <span className="capitalize">{item.emergencyType}</span>
                    </h3>
                    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" /> {item.patientPhone}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {item.location?.address || "GPS shared"}
                      </span>
                      {item.triagedBy && <span>Handled by: {item.triagedBy}</span>}
                    </div>
                    {item.notes && (
                      <p className="text-xs text-muted-foreground">Patient notes: {item.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={item.priority}
                      disabled={isBusy}
                      onChange={(e) =>
                        updateEmergency(item.id, { priority: e.target.value }, "Priority updated")
                      }
                      className="h-9 px-3 rounded-lg bg-background border border-white/15 text-xs font-medium"
                    >
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
                  <div>
                    <label className="text-[11px] text-muted-foreground block mb-1">Assign Hospital</label>
                    <select
                      value={draft.hospitalId}
                      onChange={(e) =>
                        setDispatchForm({
                          ...dispatchForm,
                          [item.id]: { ...draft, hospitalId: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-background border border-white/15 text-xs"
                    >
                      {hospitals.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({h.availableBeds} beds)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] text-muted-foreground block mb-1">Assign Ambulance</label>
                    <select
                      value={draft.ambulance}
                      onChange={(e) =>
                        setDispatchForm({
                          ...dispatchForm,
                          [item.id]: { ...draft, ambulance: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-background border border-white/15 text-xs"
                    >
                      {ambulances.map((a) => (
                        <option key={a.id} value={a.vehicleNumber}>
                          {a.vehicleNumber} • {a.driverName} ({a.status})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] text-muted-foreground block mb-1">ETA (min)</label>
                      <Input
                        type="number"
                        min={1}
                        max={120}
                        value={draft.eta}
                        onChange={(e) =>
                          setDispatchForm({
                            ...dispatchForm,
                            [item.id]: { ...draft, eta: e.target.value },
                          })
                        }
                        className="h-9 text-xs bg-background border-white/15"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[11px] text-muted-foreground block mb-1">Triage / Dispatch Note</label>
                      <Input
                        value={draft.notes}
                        placeholder="Team ready..."
                        onChange={(e) =>
                          setDispatchForm({
                            ...dispatchForm,
                            [item.id]: { ...draft, notes: e.target.value },
                          })
                        }
                        className="h-9 text-xs bg-background border-white/15"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(item.status === "pending" || item.status === "accepted") && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        updateEmergency(
                          item.id,
                          {
                            action: "approve_dispatch",
                            assignedHospitalId: draft.hospitalId,
                            assignedAmbulanceId: draft.ambulance,
                            estimatedArrival: Number(draft.eta) || 8,
                            triageNotes: draft.notes || `Dispatched by ${user?.name || "Staff"}`,
                          },
                          `Ambulance ${draft.ambulance} approved & dispatched!`
                        )
                      }
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                    >
                      <Ambulance className="w-4 h-4" />
                      Approve &amp; Dispatch Ambulance
                    </Button>
                  )}

                  {item.status === "ambulance_dispatched" && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        updateEmergency(
                          item.id,
                          { status: "in_transit", triageNotes: draft.notes },
                          "Marked ambulance in transit"
                        )
                      }
                      className="rounded-lg bg-blue-600 hover:bg-blue-500 text-white gap-1.5"
                    >
                      <Navigation className="w-4 h-4" />
                      Mark In Transit
                    </Button>
                  )}

                  {item.status === "in_transit" && (
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() =>
                        updateEmergency(
                          item.id,
                          { status: "arrived", triageNotes: draft.notes },
                          "Marked patient arrived at ER"
                        )
                      }
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Arrived
                    </Button>
                  )}

                  {!["completed", "cancelled"].includes(item.status) && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() =>
                          updateEmergency(
                            item.id,
                            { status: "completed", triageNotes: draft.notes },
                            "Emergency marked completed and ambulance released"
                          )
                        }
                        className="rounded-lg gap-1.5"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Complete Case
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() =>
                          updateEmergency(
                            item.id,
                            { status: "cancelled", triageNotes: draft.notes || "Declined by staff" },
                            "Emergency request cancelled"
                          )
                        }
                        className="rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel / Decline
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
