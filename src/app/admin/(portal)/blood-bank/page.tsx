"use client";

import { useState, useEffect, useCallback } from "react";
import { Droplets, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function AdminBloodBankPage() {
  const { token } = useAuthStore();
  const [centers, setCenters] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Record<string, number>>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [cRes, rRes] = await Promise.all([
        apiFetch("/api/admin/blood-banks"),
        apiFetch("/api/blood-requests?status=all"),
      ]);
      if (cRes.ok && cRes.data.success) {
        const list = cRes.data.bloodBanks || [];
        setCenters(list);
        const initDrafts: Record<string, Record<string, number>> = {};
        list.forEach((c: any) => {
          const stockMap: Record<string, number> = {};
          (c.availability || []).forEach((a: any) => {
            stockMap[a.type] = a.quantity;
          });
          initDrafts[c.dbId] = stockMap;
        });
        setDrafts(initDrafts);
      }
      if (rRes.ok && rRes.data.success) setRequests(rRes.data.requests || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveStock = async (dbId: string, name: string) => {
    setSavingId(dbId);
    try {
      const res = await apiFetch("/api/admin/blood-banks", {
        method: "PATCH",
        body: JSON.stringify({ dbId, stockUnits: drafts[dbId] }),
      });
      if (res.ok) {
        toast.success(`Saved verified blood stock for ${name}`);
        await loadData();
      } else {
        toast.error(res.error || "Could not update stock");
      }
    } finally {
      setSavingId("");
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
          <Droplets className="w-5 h-5 text-red-600" />
          Blood Bank Inventory &amp; Request Management
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Update verified blood unit counts persisted in SQLite and MongoDB MedicalDjango.
        </p>
      </div>

      <div className="space-y-4">
        {centers.map((center) => (
          <div key={center.id} className="clinical-surface p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">{center.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {center.type} | {center.address} | {center.phone}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => void handleSaveStock(center.dbId, center.name)}
                disabled={savingId === center.dbId}
                className="rounded-lg shrink-0"
              >
                {savingId === center.dbId ? "Saving..." : "Save Verified Stock"}
              </Button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {GROUPS.map((grp) => (
                <div key={grp} className="space-y-1">
                  <label className="block font-mono text-[11px] font-semibold text-muted-foreground">
                    {grp}
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={5000}
                    value={drafts[center.dbId]?.[grp] ?? 0}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [center.dbId]: {
                          ...(prev[center.dbId] || {}),
                          [grp]: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="h-9 font-mono text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="clinical-surface p-5 space-y-3">
        <h2 className="text-base font-bold">Hospital Blood Requests ({requests.length})</h2>
        <div className="divide-y divide-border">
          {requests.map((r) => (
            <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <span className="font-mono font-bold text-red-700 dark:text-red-400 mr-2">{r.bloodType}</span>
                <span className="font-semibold">{r.hospital}</span>
                <span className="text-xs text-muted-foreground ml-2">
                  ({r.unitsNeeded} units | {r.urgency})
                </span>
              </div>
              <span className="font-mono text-xs capitalize px-2 py-0.5 rounded-md bg-secondary border border-border w-fit">
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
