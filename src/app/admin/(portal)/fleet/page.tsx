"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Ambulance, AlertTriangle, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { ClinicalMap, type MapMarker } from "@/components/map/ClinicalMap";
import { toast } from "sonner";

export default function AdminFleetPage() {
  const { token } = useAuthStore();
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    vehicleNumber: "",
    driverName: "",
    driverPhone: "",
    vehicleType: "advanced",
  });

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [ambRes, emgRes] = await Promise.all([
        apiFetch("/api/admin/ambulances"),
        apiFetch("/api/emergency/queue"),
      ]);
      if (ambRes.ok && ambRes.data.success) setAmbulances(ambRes.data.ambulances || []);
      if (emgRes.ok && emgRes.data.success) setEmergencies(emgRes.data.queue || []);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/admin/ambulances", {
        method: "POST",
        body: JSON.stringify(form),
      });
      if (res.ok && res.data.success) {
        toast.success(`Registered vehicle ${res.data.ambulance.vehicleNumber}`);
        setForm({ vehicleNumber: "", driverName: "", driverPhone: "", vehicleType: "advanced" });
        setShowAdd(false);
        await loadData();
      } else {
        toast.error(res.error || "Could not register ambulance");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    const res = await apiFetch("/api/admin/ambulances", {
      method: "PATCH",
      body: JSON.stringify({ id, status: nextStatus }),
    });
    if (res.ok) {
      toast.success("Vehicle status updated");
      await loadData();
    } else {
      toast.error(res.error || "Could not update ambulance");
    }
  };

  const mapMarkers: MapMarker[] = useMemo(() => {
    const items: MapMarker[] = [];
    emergencies
      .filter((e) => !["completed", "cancelled"].includes(e.status))
      .forEach((e) => {
        if (typeof e.location?.lat === "number" && typeof e.location?.lng === "number") {
          items.push({
            id: `emg-${e.id}`,
            lat: e.location.lat,
            lng: e.location.lng,
            title: `SOS #${e.id}: ${e.patientName}`,
            subtitle: `${e.emergencyType} (${e.status})`,
            tone: "patient",
          });
        }
      });
    ambulances.forEach((a) => {
      if (typeof a.currentLocation?.lat === "number" && typeof a.currentLocation?.lng === "number") {
        items.push({
          id: `amb-${a.id}`,
          lat: a.currentLocation.lat,
          lng: a.currentLocation.lng,
          title: `${a.vehicleNumber} (${a.status})`,
          subtitle: a.driverName,
          tone: "ambulance",
        });
      }
    });
    return items;
  }, [emergencies, ambulances]);

  return (
    <div className="space-y-6">
      <div className="clinical-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Ambulance className="w-5 h-5 text-primary" />
            Ambulance Fleet &amp; Emergency Monitoring
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Register dispatch vehicles, update unit availability, and monitor active SOS incidents.
          </p>
        </div>
        <Button onClick={() => setShowAdd((p) => !p)} className="rounded-lg gap-2 shrink-0">
          <Plus className="w-4 h-4" />
          {showAdd ? "Close Form" : "Add Ambulance"}
        </Button>
      </div>

      {showAdd && (
        <form onSubmit={handleAddVehicle} className="clinical-surface p-6 space-y-4">
          <h2 className="text-base font-bold">Register Fleet Vehicle</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Vehicle Number *</Label>
              <Input required value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} placeholder="PB-08-EM-9901" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Driver Name *</Label>
              <Input required value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} placeholder="Gurpreet Singh" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Driver Phone *</Label>
              <Input required value={form.driverPhone} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} placeholder="+91-98155-00108" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Unit Grade</Label>
              <select
                value={form.vehicleType}
                onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                className="w-full h-10 rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="basic">Basic Life Support (BLS)</option>
                <option value="advanced">Advanced Life Support (ALS)</option>
                <option value="critical">Critical ICU</option>
              </select>
            </div>
          </div>
          <Button type="submit" disabled={saving} className="rounded-lg">
            {saving ? "Registering..." : "Save Vehicle"}
          </Button>
        </form>
      )}

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : (
        <>
          <div className="clinical-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                Active Incidents &amp; Fleet Positions
              </h2>
              <span className="font-mono text-xs text-muted-foreground">
                {emergencies.filter((e) => !["completed", "cancelled"].includes(e.status)).length} active SOS
              </span>
            </div>
            <ClinicalMap center={[31.326, 75.5762]} zoom={11} markers={mapMarkers} heightClass="h-64" />
          </div>

          <div className="clinical-surface p-5 overflow-x-auto">
            <h2 className="text-base font-bold mb-4">Registered Ambulance Fleet ({ambulances.length})</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-mono uppercase text-muted-foreground">
                  <th className="py-2 pr-4">Vehicle</th>
                  <th className="py-2 pr-4">Driver</th>
                  <th className="py-2 pr-4">Phone</th>
                  <th className="py-2 pr-4">Grade</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ambulances.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-4 font-mono font-semibold">{a.vehicleNumber}</td>
                    <td className="py-2.5 pr-4">{a.driverName}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{a.driverPhone}</td>
                    <td className="py-2.5 pr-4 capitalize text-xs text-muted-foreground">{a.vehicleType}</td>
                    <td className="py-2.5">
                      <select
                        value={a.status}
                        onChange={(e) => void handleStatusChange(a.id, e.target.value)}
                        className="h-8 rounded-md border border-border bg-secondary px-2 text-xs"
                      >
                        <option value="available">available</option>
                        <option value="on_route">on_route</option>
                        <option value="busy">busy</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
