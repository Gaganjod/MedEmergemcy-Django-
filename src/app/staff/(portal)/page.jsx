"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Ambulance,
  CalendarCheck,
  BedDouble,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  Phone,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const PRIORITY_STYLE = {
  critical: "bg-red-500/15 border-red-500/30 text-red-700 dark:text-red-400",
  high: "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300",
  medium: "bg-secondary border-border text-foreground",
  low: "bg-secondary border-border text-muted-foreground",
};

export default function StaffCommandCenterPage() {
  const { token, user, sessionReady } = useAuthStore();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [selectedAmbulances, setSelectedAmbulances] = useState({});

  const fetchOverview = useCallback(async () => {
    if (!token && !sessionReady) return;
    if (!token && sessionReady) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch("/api/staff/overview");
      if (res.ok && res.data.success) {
        setOverview(res.data);
      } else if (res.error) {
        toast.error(res.error);
      }
    } catch {
      // retry next polling interval
    } finally {
      setLoading(false);
    }
  }, [token, sessionReady]);

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 5000);
    return () => clearInterval(timer);
  }, [fetchOverview]);

  const handleDispatchAmbulance = async (emg) => {
    setBusyKey(`emg-${emg.id}`);
    const available =
      overview?.ambulances?.find((a) => a.status === "available") ||
      overview?.ambulances?.[0];
    const ambVehicle = selectedAmbulances[emg.id] || available?.vehicleNumber || "";

    try {
      const res = await apiFetch("/api/emergency/queue", {
        method: "PATCH",
        body: JSON.stringify({
          id: emg.id,
          action: "approve_dispatch",
          assignedAmbulanceId: ambVehicle,
          assignedHospitalId: emg.assignedHospitalId?.id,
          estimatedArrival: emg.estimatedArrival || 8,
          triageNotes: `Approved & dispatched by ${user?.name || "Medical Staff"}`,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success(
          `Ambulance ${res.data.emergency?.assignedAmbulanceId || ambVehicle} dispatched to ${emg.patientName}`
        );
        await fetchOverview();
      } else {
        toast.error(res.error || "Could not dispatch ambulance");
      }
    } catch {
      toast.error("Failed to dispatch ambulance");
    } finally {
      setBusyKey("");
    }
  };

  const handleAppointmentDecision = async (appt, action) => {
    setBusyKey(`appt-${appt.id}`);
    try {
      const res = await apiFetch("/api/staff/appointments", {
        method: "PATCH",
        body: JSON.stringify({
          id: appt.id,
          action,
          staffNotes:
            action === "approve"
              ? `Confirmed by ${user?.name || "Medical Staff"}`
              : `Declined by ${user?.name || "Medical Staff"}`,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success(
          action === "approve"
            ? `Approved appointment for ${appt.patientName || "Patient"}`
            : `Declined appointment for ${appt.patientName || "Patient"}`
        );
        await fetchOverview();
      } else {
        toast.error(res.error || "Could not update appointment");
      }
    } catch {
      toast.error("Failed to update appointment");
    } finally {
      setBusyKey("");
    }
  };

  if (loading && !overview) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
      </div>
    );
  }

  const m = overview?.metrics || {};
  const pendingEmgs = overview?.pendingEmergencyList || [];
  const pendingAppts = overview?.pendingAppointmentList || [];
  const ambulances = overview?.ambulances || [];

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <div className="glass-card p-6 sm:p-7 border-emerald-500/20 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 90% 10%, rgba(16, 185, 129, 0.1), transparent 50%)",
          }}
        />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-400 mb-1.5">
              Hospital Operations Console
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Staff Command Center
            </h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">
              Approve incoming SOS ambulance requests, review patient appointment queues, and monitor bed occupancy.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link href="/staff/emergencies">
              <Button className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white gap-2 font-semibold">
                <Ambulance className="w-4 h-4" />
                ER Dispatch ({m.activeEmergencies || 0})
              </Button>
            </Link>
            <Link href="/staff/appointments">
              <Button variant="outline" className="h-10 rounded-xl gap-2">
                <CalendarCheck className="w-4 h-4" />
                Appointments
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Telemetry KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clinical-surface p-5 border-amber-500/20">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Pending SOS</span>
            <Ambulance className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums text-amber-400">
            {m.pendingEmergencies ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {m.dispatchedEmergencies ?? 0} currently en route
          </p>
        </div>

        <div className="clinical-surface p-5 border-emerald-500/20">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Pending Appointments</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums text-emerald-400">
            {m.pendingAppointments ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {m.approvedAppointments ?? 0} approved upcoming
          </p>
        </div>

        <div className="clinical-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Fleet Ready</span>
            <Ambulance className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            {m.availableAmbulances ?? 0}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / {m.totalAmbulances ?? 0}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Available for dispatch</p>
        </div>

        <div className="clinical-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Available Beds</span>
            <BedDouble className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums text-blue-400">
            {m.availableHospitalBeds ?? 0}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {m.reservedBeds ?? 0} active reservations
          </p>
        </div>
      </div>

      {/* Action Queues */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Incoming Ambulance Queue */}
        <div className="clinical-surface p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/70">
            <div>
              <h2 className="text-base font-semibold">Incoming Ambulance Requests</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Assign an available fleet unit to approve dispatch
              </p>
            </div>
            <Link
              href="/staff/emergencies"
              className="text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium"
            >
              Manage Queue
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingEmgs.length === 0 ? (
            <div className="p-8 rounded-xl bg-secondary/40 border border-border/70 text-center text-xs text-muted-foreground">
              No pending SOS ambulance requests right now.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingEmgs.map((emg) => {
                const priStyle =
                  PRIORITY_STYLE[emg.priority?.toLowerCase()] || PRIORITY_STYLE.medium;
                return (
                  <div
                    key={emg.id}
                    className="p-4 rounded-xl bg-secondary/40 border border-border space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold uppercase ${priStyle}`}
                          >
                            {emg.priority} • Pending
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            SOS #{emg.id}
                          </span>
                        </div>
                        <h3 className="font-semibold text-sm mt-1.5">
                          {emg.patientName}{" "}
                          <span className="text-muted-foreground font-normal capitalize">
                            ({emg.emergencyType})
                          </span>
                        </h3>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1">
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {emg.patientPhone}
                          </span>
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3" />{" "}
                            {emg.location?.address || "GPS shared"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={
                          selectedAmbulances[emg.id] ||
                          ambulances.find((a) => a.status === "available")?.vehicleNumber ||
                          ambulances[0]?.vehicleNumber ||
                          ""
                        }
                        onChange={(e) =>
                          setSelectedAmbulances({
                            ...selectedAmbulances,
                            [emg.id]: e.target.value,
                          })
                        }
                        className="flex-1 h-9 px-3 rounded-lg bg-background border border-border text-xs"
                      >
                        {ambulances.map((amb) => (
                          <option key={amb.id} value={amb.vehicleNumber}>
                            {amb.vehicleNumber} • {amb.driverName} ({amb.status})
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        disabled={busyKey === `emg-${emg.id}`}
                        onClick={() => handleDispatchAmbulance(emg)}
                        className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 shrink-0 font-semibold"
                      >
                        <Ambulance className="w-3.5 h-3.5" />
                        Approve &amp; Send
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pending Appointments */}
        <div className="clinical-surface p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/70">
            <div>
              <h2 className="text-base font-semibold">Pending Appointment Approvals</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Confirm OPD consultation slots for patients
              </p>
            </div>
            <Link
              href="/staff/appointments"
              className="text-xs text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium"
            >
              Review All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingAppts.length === 0 ? (
            <div className="p-8 rounded-xl bg-secondary/40 border border-border/70 text-center text-xs text-muted-foreground">
              All patient appointments have been reviewed.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingAppts.map((appt) => (
                <div
                  key={appt.id}
                  className="p-4 rounded-xl bg-secondary/40 border border-border space-y-3"
                >
                  <div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-300 text-[10px] font-semibold uppercase">
                      Pending Staff Approval
                    </span>
                    <h3 className="font-semibold text-sm mt-1.5">
                      {appt.patientName || "Patient"} &rarr; {appt.doctorName}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {appt.specialization} • {appt.hospital}
                    </p>
                    <p className="text-xs text-blue-300 mt-1 font-medium">
                      {appt.date} at {appt.time} ({appt.type})
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={busyKey === `appt-${appt.id}`}
                      onClick={() => handleAppointmentDecision(appt, "approve")}
                      className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyKey === `appt-${appt.id}`}
                      onClick={() => handleAppointmentDecision(appt, "decline")}
                      className="h-9 rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Decline
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
