"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  User,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function StaffAppointmentsPage() {
  const { token, user } = useAuthStore();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalCount: 0,
    pendingCount: 0,
    approvedCount: 0,
    completedCount: 0,
    cancelledCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState("all");
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    if (!token) return;
    try {
      const qs = statusFilter !== "all" ? `?status=${encodeURIComponent(statusFilter)}` : "";
      const res = await apiFetch(`/api/staff/appointments${qs}`);
      if (res.ok && res.data.success) {
        setAppointments(res.data.appointments || []);
        setSummary(res.data.summary || summary);
      } else if (res.error) {
        toast.error(res.error);
      }
    } catch {
      // retry next interval
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleAction = async (appt: any, action: "approve" | "decline" | "complete") => {
    setBusyId(appt.id);
    const staffNotes =
      notesMap[appt.id] !== undefined
        ? notesMap[appt.id]
        : action === "approve"
        ? `Confirmed with ${appt.doctorName}`
        : action === "complete"
        ? "Consultation completed"
        : "Slot unavailable — please reschedule";

    try {
      const res = await apiFetch("/api/staff/appointments", {
        method: "PATCH",
        body: JSON.stringify({
          id: appt.id,
          action,
          staffNotes: staffNotes || `Reviewed by ${user?.name || "Medical Staff"}`,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success(`Appointment marked ${res.data.appointment?.status}`);
        await fetchAppointments();
      } else {
        toast.error(res.error || "Could not update appointment");
      }
    } catch {
      toast.error("Failed to update appointment");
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
      <div className="glass-card p-6 border border-emerald-500/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Appointment Approvals</h1>
          <p className="text-sm text-muted-foreground">
            Review patient appointment bookings, confirm consultation slots, or decline unavailable timings.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: "all", label: `All (${summary.totalCount})` },
            { key: "pending", label: `Pending (${summary.pendingCount})` },
            { key: "scheduled", label: `Approved (${summary.approvedCount})` },
            { key: "completed", label: `Completed (${summary.completedCount})` },
            { key: "cancelled", label: `Cancelled (${summary.cancelledCount})` },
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

      {appointments.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <CalendarCheck className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-semibold">No appointments in this filter</p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((appt) => {
            const isBusy = busyId === appt.id;
            return (
              <div key={appt.id} className="glass-card p-5 border border-white/10 space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          appt.status === "pending"
                            ? "bg-amber-500/20 text-amber-300"
                            : appt.status === "scheduled"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : appt.status === "completed"
                            ? "bg-blue-500/20 text-blue-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {appt.status === "pending"
                          ? "Pending Staff Approval"
                          : appt.status === "scheduled"
                          ? "Approved"
                          : appt.status}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-xs">{appt.type}</span>
                    </div>

                    <h3 className="text-lg font-semibold flex items-center gap-2 mt-1">
                      <User className="w-4 h-4 text-emerald-400" />
                      {appt.patientName || "Patient"} &rarr; {appt.doctorName}
                    </h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5" />
                      {appt.specialization} • {appt.hospital}
                    </p>
                    <p className="text-xs text-blue-300 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {appt.date} at {appt.time}
                      {appt.patientPhone ? ` • Phone: ${appt.patientPhone}` : ""}
                    </p>
                    {appt.notes && (
                      <p className="text-xs text-muted-foreground mt-1">Patient note: {appt.notes}</p>
                    )}
                    {appt.approvedBy && (
                      <p className="text-xs text-emerald-400 mt-1">
                        Reviewed by: {appt.approvedBy}
                        {appt.staffNotes ? ` • ${appt.staffNotes}` : ""}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:items-end gap-2 min-w-[260px]">
                    <Input
                      placeholder="Optional staff note for patient..."
                      value={notesMap[appt.id] ?? appt.staffNotes ?? ""}
                      onChange={(e) => setNotesMap({ ...notesMap, [appt.id]: e.target.value })}
                      className="h-9 text-xs bg-background border-white/15"
                    />
                    <div className="flex flex-wrap gap-2">
                      {appt.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleAction(appt, "approve")}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Approve Appointment
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleAction(appt, "decline")}
                            className="rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            Decline
                          </Button>
                        </>
                      )}

                      {appt.status === "scheduled" && (
                        <>
                          <Button
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleAction(appt, "complete")}
                            className="rounded-lg bg-blue-600 hover:bg-blue-500 text-white gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Mark Completed
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleAction(appt, "decline")}
                            className="rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 gap-1.5"
                          >
                            <XCircle className="w-4 h-4" />
                            Cancel
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
