"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  Building2,
  Calendar,
  Clock,
  FileText,
  Heart,
  MapPin,
  BellRing,
  Star,
  TrendingUp,
  Activity,
  Droplets,
  Phone,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Loader2,
  CalendarClock,
  BedDouble,
  CheckCircle2,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

const quickActions = [
  {
    icon: AlertTriangle,
    label: "Emergency SOS",
    subtitle: "Request live dispatch",
    href: "/emergency",
    urgent: true,
  },
  {
    icon: Building2,
    label: "Hospitals & Beds",
    subtitle: "Compare ward availability",
    href: "/dashboard/hospitals",
  },
  {
    icon: Calendar,
    label: "Book Appointment",
    subtitle: "Schedule specialist OPD",
    href: "/dashboard/appointments",
  },
  {
    icon: Droplets,
    label: "Blood Bank",
    subtitle: "Stock & donor network",
    href: "/dashboard/blood-bank",
  },
];

export default function DashboardPage() {
  const { user, token } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [reminders, setReminders] = useState([]);
  const [records, setRecords] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [activeEmergency, setActiveEmergency] = useState(null);
  const [emergencyHistory, setEmergencyHistory] = useState([]);
  const [healthMetric, setHealthMetric] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loadingReminders, setLoadingReminders] = useState(true);
  const [loadingRecords, setLoadingRecords] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [loadingHealthMetric, setLoadingHealthMetric] = useState(true);
  const [loadingHospitals, setLoadingHospitals] = useState(true);
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [healthFormData, setHealthFormData] = useState({
    heartRate: "",
    bloodPressureSystolic: "",
    bloodPressureDiastolic: "",
    bloodSugar: "",
  });
  const [submittingHealth, setSubmittingHealth] = useState(false);
  const [locationError, setLocationError] = useState(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (token) {
      fetchReminders();
      fetchRecords();
      fetchAppointments();
      fetchHealthMetric();
      fetchActiveEmergency();
    } else {
      setLoadingReminders(false);
      setLoadingRecords(false);
      setLoadingAppointments(false);
      setLoadingHealthMetric(false);
    }
    fetchNearbyHospitals();
  }, [token]);

  const fetchActiveEmergency = async () => {
    const res = await apiFetch("/api/emergency?patientId=me");
    if (res.ok) {
      const list = res.data.emergencies || [];
      setEmergencyHistory(list);
      const found = list.find((e) => !["completed", "cancelled"].includes(e.status));
      if (found) setActiveEmergency(found);
    }
  };

  const fetchRegionalFallback = async () => {
    try {
      const response = await fetch("/api/hospitals");
      const data = await response.json();
      if (data.hospitals?.length) {
        setHospitals(data.hospitals);
        setLocationError(null);
      }
    } catch {
      // keep existing error state if directory also unreachable
    } finally {
      setLoadingHospitals(false);
    }
  };

  const fetchNearbyHospitals = async () => {
    setLoadingHospitals(true);
    setLocationError(null);
    if (!navigator.geolocation) {
      await fetchRegionalFallback();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const response = await fetch("/api/hospitals/nearby", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              radius: 5000,
            }),
          });
          const data = await response.json();
          if (data.success) setHospitals(data.hospitals || []);
        } catch {
          await fetchRegionalFallback();
        } finally {
          setLoadingHospitals(false);
        }
      },
      async () => {
        await fetchRegionalFallback();
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 300000 }
    );
  };

  const fetchHealthMetric = async () => {
    try {
      const res = await apiFetch("/api/health-metrics");
      if (res.ok && res.data.metric) setHealthMetric(res.data.metric);
    } finally {
      setLoadingHealthMetric(false);
    }
  };

  const fetchReminders = async () => {
    try {
      const res = await apiFetch("/api/reminders");
      if (res.ok && res.data.reminders) setReminders(res.data.reminders);
    } finally {
      setLoadingReminders(false);
    }
  };

  const fetchRecords = async () => {
    try {
      const res = await apiFetch("/api/medical-records");
      if (res.ok && res.data.records) setRecords(res.data.records);
    } finally {
      setLoadingRecords(false);
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await apiFetch("/api/appointments");
      if (res.ok && res.data.appointments) setAppointments(res.data.appointments);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const handleToggleTaken = async (id, taken) => {
    const res = await apiFetch("/api/reminders", {
      method: "PUT",
      body: JSON.stringify({ id, taken: !taken }),
    });
    if (res.ok && res.data.success) {
      setReminders(reminders.map((r) => (r._id === id ? { ...r, taken: !taken } : r)));
      toast.success(!taken ? "Marked as taken" : "Marked pending");
    } else if (res.error) {
      toast.error(res.error);
    }
  };

  const handleHealthFormSubmit = async (e) => {
    e.preventDefault();
    setSubmittingHealth(true);
    try {
      const res = await apiFetch("/api/health-metrics", {
        method: "POST",
        body: JSON.stringify({
          heartRate: healthFormData.heartRate ? Number(healthFormData.heartRate) : undefined,
          bloodPressureSystolic: healthFormData.bloodPressureSystolic
            ? Number(healthFormData.bloodPressureSystolic)
            : undefined,
          bloodPressureDiastolic: healthFormData.bloodPressureDiastolic
            ? Number(healthFormData.bloodPressureDiastolic)
            : undefined,
          bloodSugar: healthFormData.bloodSugar ? Number(healthFormData.bloodSugar) : undefined,
        }),
      });
      if (res.ok && res.data.success) {
        setHealthMetric(res.data.metric);
        setShowHealthForm(false);
        setHealthFormData({
          heartRate: "",
          bloodPressureSystolic: "",
          bloodPressureDiastolic: "",
          bloodSugar: "",
        });
        toast.success("Vitals updated");
      } else {
        toast.error(res.error || "Could not save health metrics");
      }
    } catch {
      toast.error("Failed to save health metrics");
    } finally {
      setSubmittingHealth(false);
    }
  };

  const upcomingAppointment =
    appointments.find((a) => a.status === "scheduled") ||
    appointments.find((a) => a.status === "pending");

  const takenCount = reminders.filter((r) => r.taken).length;
  const adherencePct =
    reminders.length > 0 ? Math.round((takenCount / reminders.length) * 100) : null;

  const firstName = mounted && user?.name ? user.name.split(" ")[0] : "Patient";

  return (
    <div className="space-y-6">
      {/* Calm Clinical Overview Header */}
      <div className="glass-card p-6 sm:p-7 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 90% 10%, rgba(225, 29, 72, 0.1), transparent 50%)",
          }}
        />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-1.5">
              Personal Health Command
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Good day, {firstName}
            </h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">
              Monitor baseline vitals, review hospital bed readiness, and manage your appointments or emergency requests.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link href="/dashboard/hospitals">
              <Button variant="outline" className="rounded-xl h-11 px-5">
                Find Hospital
              </Button>
            </Link>
            <Link href="/emergency">
              <Button className="rounded-xl h-11 px-6 bg-red-600 hover:bg-red-500 text-white font-semibold shadow-md shadow-red-600/20 emergency-pulse gap-2">
                <AlertTriangle className="w-4 h-4" />
                HELP NOW
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Active Emergency Banner */}
      {activeEmergency && (
        <div className="clinical-surface p-5 border-amber-500/35 bg-amber-500/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse mt-1.5 shrink-0" />
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase text-amber-400">
                Live SOS Request #{activeEmergency.id}
              </p>
              <p className="font-semibold text-sm capitalize mt-0.5">
                {activeEmergency.status.replaceAll("_", " ")} •{" "}
                {activeEmergency.assignedAmbulanceId
                  ? `Ambulance ${activeEmergency.assignedAmbulanceId} dispatched`
                  : "Awaiting medical staff approval"}
              </p>
              {activeEmergency.assignedHospitalId?.name && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Hospital: {activeEmergency.assignedHospitalId.name}
                  {activeEmergency.estimatedArrival
                    ? ` • ETA ${activeEmergency.estimatedArrival} min`
                    : ""}
                </p>
              )}
            </div>
          </div>
          <Link href="/emergency">
            <Button
              size="sm"
              className="rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold shrink-0"
            >
              View Live Tracker
            </Button>
          </Link>
        </div>
      )}

      {/* Vitals & Readiness Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="clinical-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Heart Rate</span>
            <Heart className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            {loadingHealthMetric ? "--" : healthMetric?.heartRate ?? "--"}
            <span className="text-xs font-normal text-muted-foreground ml-1.5">bpm</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Resting baseline</p>
        </div>

        <div className="clinical-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Blood Pressure</span>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            {loadingHealthMetric
              ? "--"
              : healthMetric?.bloodPressureSystolic && healthMetric?.bloodPressureDiastolic
              ? `${healthMetric.bloodPressureSystolic}/${healthMetric.bloodPressureDiastolic}`
              : "--"}
            <span className="text-xs font-normal text-muted-foreground ml-1.5">mmHg</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Systolic / Diastolic</p>
        </div>

        <div className="clinical-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Blood Sugar</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            {loadingHealthMetric ? "--" : healthMetric?.bloodSugar ?? "--"}
            <span className="text-xs font-normal text-muted-foreground ml-1.5">mg/dL</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Fasting glucose</p>
        </div>

        <div className="clinical-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Dose Adherence</span>
            <BellRing className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold tabular-nums">
            {adherencePct !== null ? `${adherencePct}%` : "--"}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {reminders.length > 0
              ? `${takenCount} of ${reminders.length} doses taken`
              : "No active schedule"}
          </p>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {quickActions.map((action) => (
          <Link key={action.href} href={action.href} className="group block">
            <div
              className={`clinical-surface p-4 flex items-center justify-between gap-3 transition-all hover:border-foreground/20 ${
                action.urgent
                  ? "border-red-500/30 bg-red-500/[0.04] hover:border-red-500/50"
                  : ""
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    action.urgent
                      ? "bg-red-500/15 border-red-500/25 text-red-400"
                      : "bg-secondary border-border text-foreground group-hover:text-red-400"
                  }`}
                >
                  <action.icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold truncate">{action.label}</h3>
                  <p className="text-xs text-muted-foreground truncate">{action.subtitle}</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
            </div>
          </Link>
        ))}
      </div>

      {/* Main Bento Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Nearby Partner Hospitals */}
        <div className="lg:col-span-8 clinical-surface p-6">
          <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-border/70">
            <div>
              <h3 className="text-base font-semibold">Nearby Hospitals</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Live ward capacity and emergency availability
              </p>
            </div>
            <Link
              href="/dashboard/hospitals"
              className="text-xs font-semibold text-red-400 hover:text-red-300 inline-flex items-center gap-1"
            >
              View Directory
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loadingHospitals ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : locationError ? (
            <div className="text-center py-10">
              <MapPin className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground mb-3">{locationError}</p>
              <Button size="sm" onClick={fetchNearbyHospitals} variant="outline">
                Try Again
              </Button>
            </div>
          ) : hospitals.length === 0 ? (
            <div className="text-center py-10">
              <Building2 className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm font-medium mb-1">No nearby hospitals found</p>
              <p className="text-xs text-muted-foreground">
                Enable location access to find emergency hospitals near you.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {hospitals.slice(0, 3).map((hospital) => {
                const occupancyPct =
                  typeof hospital.totalBeds === "number" && hospital.totalBeds > 0
                    ? Math.round(((hospital.availableBeds ?? 0) / hospital.totalBeds) * 100)
                    : null;

                return (
                  <div
                    key={hospital.id}
                    className="p-4 rounded-xl bg-secondary/40 border border-border/70 hover:border-foreground/15 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-lg bg-secondary border border-border flex items-center justify-center text-primary shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-sm truncate">{hospital.name}</h4>
                          {hospital.isEmergencyAvailable && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 text-[10px] font-semibold">
                              24/7 ER
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{hospital.address}</span>
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-xs">
                          {hospital.rating > 0 && (
                            <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                              {hospital.rating.toFixed(1)}
                            </span>
                          )}
                          {typeof hospital.totalBeds === "number" && (
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground tabular-nums">
                              <BedDouble className="w-3.5 h-3.5 text-primary" />
                              <strong className="text-foreground">{hospital.availableBeds ?? 0}</strong>
                              / {hospital.totalBeds} beds open
                              {occupancyPct !== null && (
                                <span className="text-[11px] text-muted-foreground">
                                  ({occupancyPct}%)
                                </span>
                              )}
                            </span>
                          )}
                          {typeof hospital.startingBedPriceInr === "number" && (
                            <span className="text-emerald-400 font-medium tabular-nums">
                              From &#8377;{hospital.startingBedPriceInr.toLocaleString("en-IN")}/day
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                      {hospital.phone && (
                        <a href={`tel:${hospital.phone}`}>
                          <Button size="sm" variant="outline" className="rounded-lg gap-1.5 h-8 text-xs">
                            <Phone className="w-3 h-3" />
                            Call
                          </Button>
                        </a>
                      )}
                      <Link href="/dashboard/hospitals">
                        <Button size="sm" variant="ghost" className="rounded-lg h-8 text-xs gap-1">
                          Book Bed
                          <ArrowRight className="w-3 h-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Vitals Logger + Next Appointment */}
        <div className="lg:col-span-4 space-y-6">
          <div className="clinical-surface p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold">Vitals Entry</h3>
              {!showHealthForm && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowHealthForm(true)}
                  className="h-8 text-xs rounded-lg"
                >
                  Log Vitals
                </Button>
              )}
            </div>

            {showHealthForm || (!loadingHealthMetric && !healthMetric) ? (
              <form onSubmit={handleHealthFormSubmit} className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">
                    Heart Rate (bpm)
                  </label>
                  <input
                    type="number"
                    value={healthFormData.heartRate}
                    onChange={(e) =>
                      setHealthFormData({ ...healthFormData, heartRate: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg bg-secondary/50 border border-border text-sm focus:border-red-500/50 focus:outline-none"
                    placeholder="72"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Systolic</label>
                    <input
                      type="number"
                      value={healthFormData.bloodPressureSystolic}
                      onChange={(e) =>
                        setHealthFormData({
                          ...healthFormData,
                          bloodPressureSystolic: e.target.value,
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-secondary/50 border border-border text-sm focus:border-red-500/50 focus:outline-none"
                      placeholder="120"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Diastolic</label>
                    <input
                      type="number"
                      value={healthFormData.bloodPressureDiastolic}
                      onChange={(e) =>
                        setHealthFormData({
                          ...healthFormData,
                          bloodPressureDiastolic: e.target.value,
                        })
                      }
                      className="w-full h-9 px-3 rounded-lg bg-secondary/50 border border-border text-sm focus:border-red-500/50 focus:outline-none"
                      placeholder="80"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">
                    Blood Sugar (mg/dL)
                  </label>
                  <input
                    type="number"
                    value={healthFormData.bloodSugar}
                    onChange={(e) =>
                      setHealthFormData({ ...healthFormData, bloodSugar: e.target.value })
                    }
                    className="w-full h-9 px-3 rounded-lg bg-secondary/50 border border-border text-sm focus:border-red-500/50 focus:outline-none"
                    placeholder="95"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    type="submit"
                    disabled={submittingHealth}
                    size="sm"
                    className="flex-1 rounded-lg bg-red-600 hover:bg-red-500 text-white"
                  >
                    {submittingHealth ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      "Save Vitals"
                    )}
                  </Button>
                  {healthMetric && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowHealthForm(false)}
                      className="rounded-lg"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            ) : (
              <p className="text-xs text-muted-foreground leading-relaxed">
                Latest vitals are synced above. Update readings regularly before clinic appointments or emergency triage.
              </p>
            )}
          </div>

          <div className="clinical-surface p-6">
            <h3 className="text-base font-semibold mb-4">Next Appointment</h3>
            {loadingAppointments ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : upcomingAppointment ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{upcomingAppointment.doctorName}</p>
                    <p className="text-xs text-muted-foreground">
                      {upcomingAppointment.specialization}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      upcomingAppointment.status === "pending"
                        ? "bg-amber-500/10 border-amber-500/25 text-amber-400"
                        : "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                    }`}
                  >
                    {upcomingAppointment.status === "pending" ? "Pending" : "Approved"}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-secondary/45 border border-border/70 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-blue-400" />
                    <span>
                      {new Date(upcomingAppointment.date).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{upcomingAppointment.time}</span>
                  </div>
                </div>
                <Link href="/dashboard/appointments" className="block">
                  <Button variant="outline" size="sm" className="w-full rounded-lg gap-1.5">
                    Manage Appointments
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="text-center py-4">
                <CalendarClock className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-xs text-muted-foreground mb-3">No upcoming appointments</p>
                <Link href="/dashboard/appointments">
                  <Button size="sm" className="rounded-lg bg-red-600 hover:bg-red-500 text-white gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    Book Appointment
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Medical Records & Dose Reminders */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="clinical-surface p-6">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-border/70">
            <h3 className="text-base font-semibold">Recent Medical Records</h3>
            <Link
              href="/dashboard/records"
              className="text-xs font-semibold text-red-400 hover:text-red-300"
            >
              View All
            </Link>
          </div>
          {loadingRecords ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-9 h-9 mx-auto text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-3">No medical records uploaded yet</p>
              <Link href="/dashboard/records">
                <Button size="sm" variant="outline" className="rounded-lg gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  Add Record
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {records.slice(0, 4).map((record) => (
                <Link
                  key={record._id}
                  href="/dashboard/records"
                  className="flex items-center gap-3.5 p-3 rounded-xl bg-secondary/40 border border-border/70 hover:border-foreground/15 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-secondary border border-border flex items-center justify-center text-primary shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{record.title}</p>
                    <p className="text-xs text-muted-foreground">{record.date}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-[11px] capitalize text-muted-foreground shrink-0">
                    {record.type.replace("_", " ")}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="clinical-surface p-6">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-border/70">
            <h3 className="text-base font-semibold">Dose Reminders</h3>
            <Link
              href="/dashboard/reminders"
              className="text-xs font-semibold text-red-400 hover:text-red-300"
            >
              Manage
            </Link>
          </div>
          {loadingReminders ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : reminders.length === 0 ? (
            <div className="text-center py-8">
              <BellRing className="w-9 h-9 mx-auto text-muted-foreground mb-2" />
              <p className="text-xs text-muted-foreground mb-3">No medicine reminders set</p>
              <Link href="/dashboard/reminders">
                <Button size="sm" variant="outline" className="rounded-lg gap-1.5">
                  <Plus className="w-3.5 h-3.5" />
                  Add Reminder
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {reminders.slice(0, 4).map((med) => (
                <button
                  key={med._id}
                  type="button"
                  onClick={() => handleToggleTaken(med._id, med.taken)}
                  className="w-full text-left flex items-center gap-3.5 p-3 rounded-xl bg-secondary/40 border border-border/70 hover:border-foreground/15 transition-colors cursor-pointer"
                >
                  <div
                    className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                      med.taken
                        ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-400"
                        : "bg-amber-500/10 border-amber-500/25 text-amber-400"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{med.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {med.dosage} • {med.time}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                      med.taken
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                        : "bg-amber-500/10 border-amber-500/25 text-amber-400"
                    }`}
                  >
                    {med.taken ? "Taken" : "Due"}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {emergencyHistory.length > 0 && (
        <div className="clinical-surface p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-base font-semibold">Emergency Request History</h3>
            <Link href="/emergency" className="text-xs font-semibold text-primary hover:underline">
              Open SOS Console
            </Link>
          </div>
          <div className="divide-y divide-border">
            {emergencyHistory.slice(0, 4).map((emg) => (
              <div key={emg.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold capitalize">
                    #{emg.id} {emg.emergencyType}
                  </span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {emg.location?.address || "Recorded GPS"}
                    {emg.assignedAmbulanceId ? ` | Unit ${emg.assignedAmbulanceId}` : ""}
                  </span>
                </div>
                <span className="font-mono text-xs capitalize px-2.5 py-0.5 rounded-md bg-secondary border border-border w-fit">
                  {String(emg.status).replaceAll("_", " ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
