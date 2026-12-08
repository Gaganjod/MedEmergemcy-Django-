"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  Ambulance,
  Droplets,
  CalendarCheck,
  Database,
  Activity,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function AdminOverviewPage() {
  const { token, sessionReady } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    if (!token && !sessionReady) return;
    if (!token && sessionReady) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch("/api/admin/overview");
      if (res.ok && res.data.success) {
        setData(res.data);
      } else if (res.error) {
        toast.error(res.error);
      }
    } catch {
      toast.error("Failed to load admin overview");
    } finally {
      setLoading(false);
    }
  }, [token, sessionReady]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
      </div>
    );
  }

  const m = data?.metrics || {};
  const mongo = data?.mongo || {};
  const auditLogs = data?.auditLogs || [];

  const cards = [
    { label: "Total Accounts", value: m.totalUsers ?? 0, sub: `${m.patientCount ?? 0} patients, ${m.staffCount ?? 0} staff`, icon: Users, href: "/admin/users" },
    { label: "Hospital Network", value: m.hospitalCount ?? 0, sub: `${m.availableBeds ?? 0} / ${m.totalBeds ?? 0} beds free`, icon: Building2, href: "/admin/hospitals" },
    { label: "Fleet & SOS", value: `${m.availableAmbulances ?? 0}/${m.ambulanceCount ?? 0}`, sub: `${m.activeEmergencies ?? 0} active SOS requests`, icon: Ambulance, href: "/admin/fleet" },
    { label: "Blood Network", value: m.bloodBankCount ?? 0, sub: `${m.openBloodRequests ?? 0} open hospital requests`, icon: Droplets, href: "/admin/blood-bank" },
    { label: "Appointments", value: m.totalAppointments ?? 0, sub: `${m.pendingAppointments ?? 0} pending review`, icon: CalendarCheck, href: "/admin/audit" },
  ];

  return (
    <div className="space-y-6">
      <div className="clinical-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-primary mb-1">
            System Governance Overview
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Platform Administration</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Monitor users, hospital capacity, ambulance fleet, blood centers, and database sync status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3 py-2 rounded-lg bg-secondary border border-border text-xs font-mono">
            <Database className="w-3.5 h-3.5 inline mr-1.5 text-primary" />
            MongoDB {mongo.database || m.database || "MedicalDjango"}:{" "}
            <strong className={mongo.connected ? "text-primary" : "text-muted-foreground"}>
              {mongo.connected ? `Connected (${mongo.collectionCount || 0} cols)` : mongo.reason || "Standby"}
            </strong>
          </div>
          <Button variant="outline" size="sm" onClick={() => void loadOverview()} className="rounded-lg">
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="clinical-surface p-5 block hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
              <span>{card.label}</span>
              <card.icon className="w-4 h-4 text-primary" />
            </div>
            <div className="text-2xl font-bold tabular-nums">{card.value}</div>
            <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
          </Link>
        ))}
      </div>

      <section className="clinical-surface p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" />
            <h2 className="text-base font-bold">Recent System &amp; Auth Activity</h2>
          </div>
          <Link href="/admin/audit" className="text-xs font-semibold text-primary hover:underline">
            View full audit log
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-mono uppercase text-muted-foreground">
                <th className="py-2.5 pr-4">Event</th>
                <th className="py-2.5 pr-4">Account Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {auditLogs.slice(0, 10).map((log, i) => (
                <tr key={log.id || i}>
                  <td className="py-2.5 pr-4 font-mono text-xs font-medium">{log.event}</td>
                  <td className="py-2.5 pr-4">{log.email}</td>
                  <td className="py-2.5 pr-4 capitalize text-muted-foreground">{log.role}</td>
                  <td className="py-2.5 font-mono text-xs text-muted-foreground">
                    {log.timestamp ? new Date(log.timestamp).toLocaleString() : "--"}
                  </td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-muted-foreground text-xs">
                    No recent activity entries logged.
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
