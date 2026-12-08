"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Activity, ShieldAlert, Ambulance, CheckCircle2, Clock, Loader2, ShieldCheck, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const PRIORITY_STYLES: Record<string, string> = {
  critical: "bg-red-500/20 text-red-400 border-red-500/40",
  high: "bg-orange-500/20 text-orange-400 border-orange-500/40",
  medium: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  low: "bg-blue-500/20 text-blue-300 border-blue-500/40",
};

export default function EmergencyQueuePage() {
  const { token, user } = useAuthStore();
  const [queue, setQueue] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalActive: 0,
    criticalCount: 0,
    arrivedCount: 0,
    inTransitCount: 0,
  });
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchQueue();
  }, [token]);

  const fetchQueue = async () => {
    if (!token) {
      setCanManage(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch("/api/emergency/queue");
      if (res.ok && res.data.success) {
        setQueue(res.data.queue || []);
        setSummary(res.data.summary || summary);
        setCanManage(Boolean(res.data.canManageQueue));
      } else {
        setCanManage(false);
        setQueue([]);
      }
    } catch {
      toast.error("Failed to fetch emergency queue");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCase = async (id: string, priority: string, status: string, triageNotes?: string) => {
    if (!token) return;
    setUpdatingId(id);
    try {
      const res = await apiFetch("/api/emergency/queue", {
        method: "PATCH",
        body: JSON.stringify({
          id,
          priority,
          status,
          ...(triageNotes !== undefined ? { triageNotes } : {}),
        }),
      });
      if (res.ok && res.data.success) {
        toast.success("Queue triage & arrival status updated");
        fetchQueue();
      } else {
        toast.error(res.error || "Not authorized to classify priority");
      }
    } catch {
      toast.error("Failed to update emergency queue case");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-10 h-10 animate-spin text-red-400" />
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="glass-card p-10 text-center max-w-lg mx-auto my-8">
        <Lock className="w-12 h-12 mx-auto text-red-400 mb-3" />
        <h2 className="text-xl font-bold mb-2">Authorized Medical Staff Only</h2>
        <p className="text-muted-foreground text-sm mb-5">
          Emergency Queue Management &amp; triage priority classification are restricted to authorized medical staff (`staff@demo.com` / `demo123`).
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" className="rounded-xl">Back to Patient Dashboard</Button>
          </Link>
          <Link href="/staff/login">
            <Button className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
              Sign In as Medical Staff
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-1">Emergency Queue Management</h1>
            <p className="text-muted-foreground">
              Real-time hospital emergency queue, patient arrival status, priority triage classification, and case control
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/20 text-green-400 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              Authorized Medical Staff ({user?.name || "Staff"})
            </span>
            <Link href="/emergency">
              <Button size="sm" className="rounded-xl bg-gradient-to-r from-red-600 to-red-500">
                + New SOS Case
              </Button>
            </Link>
          </div>
        </div>
      </motion.div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Active Queue Cases</span>
            <Activity className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-bold mt-2">{summary.totalActive}</div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Critical Priority</span>
            <ShieldAlert className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-3xl font-bold mt-2 text-red-400">{summary.criticalCount}</div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Ambulance En Route</span>
            <Ambulance className="w-4 h-4 text-amber-300" />
          </div>
          <div className="text-3xl font-bold mt-2">{summary.inTransitCount}</div>
        </div>
        <div className="glass-card p-5">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Arrived at ER</span>
            <CheckCircle2 className="w-4 h-4 text-green-400" />
          </div>
          <div className="text-3xl font-bold mt-2 text-green-400">{summary.arrivedCount}</div>
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Clock className="w-14 h-14 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold mb-1">Emergency Queue Empty</h3>
          <p className="text-muted-foreground text-sm">New SOS requests automatically appear in priority order here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((item, i) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="glass-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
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
                    {item.priority} Priority
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-xs capitalize">
                    Status: {item.status.replace("_", " ")}
                  </span>
                </div>

                <h3 className="text-lg font-semibold">
                  {item.patientName} &mdash; <span className="capitalize">{item.emergencyType}</span>
                </h3>
                <p className="text-sm text-muted-foreground">
                  Phone: {item.patientPhone} &bull; Hospital: {item.assignedHospitalId?.name || "Awaiting Assignment"}
                  {item.assignedAmbulanceId ? ` • Ambulance: ${item.assignedAmbulanceId}` : ""}
                  {item.triagedBy ? ` • Classified by: ${item.triagedBy}` : ""}
                </p>
                {item.triageNotes && (
                  <p className="text-xs text-blue-300">Triage Note: {item.triageNotes}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={item.priority}
                  disabled={updatingId === item.id}
                  onChange={(e) => handleUpdateCase(item.id, e.target.value, item.status)}
                  className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-medium"
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <select
                  value={item.status}
                  disabled={updatingId === item.id}
                  onChange={(e) => handleUpdateCase(item.id, item.priority, e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-medium"
                >
                  <option value="pending">Pending</option>
                  <option value="accepted">Accepted</option>
                  <option value="ambulance_dispatched">Ambulance Dispatched</option>
                  <option value="in_transit">In Transit</option>
                  <option value="arrived">Arrived at Hospital</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
