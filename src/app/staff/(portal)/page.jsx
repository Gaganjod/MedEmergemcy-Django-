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

export default function StaffCommandCenterPage() {
  const { token, user } = useAuthStore();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [selectedAmbulances, setSelectedAmbulances] = useState({});

  const fetchOverview = useCallback(async () => {
    if (!token) return;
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
  }, [token]);

  useEffect(() => {
    fetchOverview();
    const timer = setInterval(fetchOverview, 5000);
    return () => clearInterval(timer);
  }, [fetchOverview]);

  const handleDispatchAmbulance = async (emg) => {
    setBusyKey(`emg-${emg.id}`);
    const available = overview?.ambulances?.find((a) => a.status === "available") || overview?.ambulances?.[0];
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
        toast.success(`Ambulance ${res.data.emergency?.assignedAmbulanceId || ambVehicle} dispatched to ${emg.patientName}`);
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
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    );
  }

  const m = overview?.metrics || {};
  const pendingEmgs = overview?.pendingEmergencyList || [];
  const pendingAppts = overview?.pendingAppointmentList || [];
  const ambulances = overview?.ambulances || [];

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 border border-emerald-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Hospital Staff Command Center</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Approve patient SOS ambulance requests, review upcoming appointments, and monitor available hospital capacity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/staff/emergencies">
            <Button className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white gap-2">
              <Ambulance className="w-4 h-4" />
              All ER Dispatch ({m.activeEmergencies || 0})
            </Button>
          </Link>
          <Link href="/staff/appointments">
            <Button variant="outline" className="rounded-xl gap-2">
              <CalendarCheck className="w-4 h-4" />
              All Appointments
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 border border-amber-500/20">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Pending Ambulance SOS</span>
            <Ambulance className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-bold mt-2 text-amber-300">{m.pendingEmergencies ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {m.dispatchedEmergencies ?? 0} currently en route
          </p>
        </div>

        <div className="glass-card p-5 border border-emerald-500/20">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Pending Appointments</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-bold mt-2 text-emerald-400">{m.pendingAppointments ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            {m.approvedAppointments ?? 0} approved upcoming
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Ambulance Fleet Ready</span>
            <Ambulance className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-bold mt-2">
            {m.availableAmbulances ?? 0} / {m.totalAmbulances ?? 0}
          </div>
          <p className="text-xs text-muted-foreground mt-1">Available for dispatch</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Available Hospital Beds</span>
            <BedDouble className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-bold mt-2 text-blue-300">{m.availableHospitalBeds ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">{m.reservedBeds ?? 0} active reservations</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Incoming Ambulance Requests</h2>
            <Link href="/staff/emergencies" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
              Manage Queue <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingEmgs.length === 0 ? (
            <div className="p-6 rounded-xl bg-white/5 text-center text-sm text-muted-foreground">
              No pending SOS ambulance requests right now.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingEmgs.map((emg) => (
                <div key={emg.id} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-semibold uppercase">
                        {emg.priority} • Pending Dispatch
                      </span>
                      <h3 className="font-semibold mt-1">
                        {emg.patientName} ({emg.emergencyType})
                      </h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> {emg.patientPhone}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {emg.location?.address || "GPS shared"}
                      </p>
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
                        setSelectedAmbulances({ ...selectedAmbulances, [emg.id]: e.target.value })
                      }
                      className="flex-1 h-9 px-3 rounded-lg bg-background border border-white/15 text-xs"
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
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                    >
                      <Ambulance className="w-3.5 h-3.5" />
                      Approve &amp; Send Ambulance
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Pending Appointment Approvals</h2>
            <Link href="/staff/appointments" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
              Review All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {pendingAppts.length === 0 ? (
            <div className="p-6 rounded-xl bg-white/5 text-center text-sm text-muted-foreground">
              All patient appointments have been reviewed.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingAppts.map((appt) => (
                <div key={appt.id} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-semibold">
                        Pending Staff Approval
                      </span>
                      <h3 className="font-semibold mt-1">
                        {appt.patientName || "Patient"} &rarr; {appt.doctorName}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {appt.specialization} • {appt.hospital}
                      </p>
                      <p className="text-xs text-blue-300 mt-0.5">
                        {appt.date} at {appt.time} ({appt.type})
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={busyKey === `appt-${appt.id}`}
                      onClick={() => handleAppointmentDecision(appt, "approve")}
                      className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyKey === `appt-${appt.id}`}
                      onClick={() => handleAppointmentDecision(appt, "decline")}
                      className="rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1.5"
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
