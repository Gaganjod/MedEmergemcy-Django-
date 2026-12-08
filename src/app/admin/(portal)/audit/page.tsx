"use client";

import { useState, useEffect, useCallback } from "react";
import { ClipboardList, CalendarCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function AdminAuditPage() {
  const { token } = useAuthStore();
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [ovRes, apRes] = await Promise.all([
        apiFetch("/api/admin/overview"),
        apiFetch("/api/staff/appointments"),
      ]);
      if (ovRes.ok && ovRes.data.success) setAuditLogs(ovRes.data.auditLogs || []);
      if (apRes.ok && apRes.data.success) setAppointments(apRes.data.appointments || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleApptStatus = async (id: string, action: "approve" | "decline" | "complete") => {
    const res = await apiFetch("/api/staff/appointments", {
      method: "PATCH",
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      toast.success("Appointment status updated");
      await loadData();
    } else {
      toast.error(res.error || "Failed to update appointment");
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="clinical-surface p-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-primary" />
          Appointment Governance &amp; System Audit Logs
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Review platform-wide OPD appointment statuses alongside authentication and admin audit logs stored in MongoDB MedicalDjango.
        </p>
      </div>

      <section className="clinical-surface p-5 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <CalendarCheck className="w-4 h-4 text-primary" />
          All Patient Appointments ({appointments.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-mono uppercase text-muted-foreground">
                <th className="py-2 pr-4">Patient</th>
                <th className="py-2 pr-4">Doctor / Hospital</th>
                <th className="py-2 pr-4">Date &amp; Time</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {appointments.map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 pr-4">
                    <div className="font-semibold">{a.patientName || "Patient"}</div>
                    <div className="text-xs text-muted-foreground">{a.patientEmail}</div>
                  </td>
                  <td className="py-2.5 pr-4 text-xs">
                    <div className="font-medium">{a.doctorName}</div>
                    <div className="text-muted-foreground">{a.hospital}</div>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs">{a.date} | {a.time}</td>
                  <td className="py-2.5 pr-4 capitalize font-mono text-xs">{a.status}</td>
                  <td className="py-2.5 flex flex-wrap gap-1.5">
                    {a.status === "pending" && (
                      <>
                        <Button size="sm" onClick={() => void handleApptStatus(a.id, "approve")} className="h-7 px-2.5 text-xs">
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void handleApptStatus(a.id, "decline")} className="h-7 px-2.5 text-xs">
                          Decline
                        </Button>
                      </>
                    )}
                    {a.status === "scheduled" && (
                      <Button size="sm" variant="outline" onClick={() => void handleApptStatus(a.id, "complete")} className="h-7 px-2.5 text-xs">
                        Complete
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="clinical-surface p-5 space-y-4">
        <h2 className="text-base font-bold">Authentication &amp; System Activity Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-mono uppercase text-muted-foreground">
                <th className="py-2 pr-4">Event</th>
                <th className="py-2 pr-4">Account Email</th>
                <th className="py-2 pr-4">Role / Context</th>
                <th className="py-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {auditLogs.map((log, i) => (
                <tr key={log.id || i}>
                  <td className="py-2 pr-4 font-mono text-xs font-medium">{log.event}</td>
                  <td className="py-2 pr-4">{log.email}</td>
                  <td className="py-2 pr-4 text-xs text-muted-foreground capitalize">{log.role}</td>
                  <td className="py-2 font-mono text-xs text-muted-foreground">
                    {log.timestamp ? new Date(log.timestamp).toLocaleString() : "--"}
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-xs text-muted-foreground">
                    No activity events recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
