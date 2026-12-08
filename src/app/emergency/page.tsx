"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  MapPin,
  Phone,
  Heart,
  ArrowLeft,
  Ambulance,
  CheckCircle2,
  Building2,
  Flame,
  Brain,
  Baby,
  Skull,
  Wind,
  Car,
  Loader2,
  Navigation,
  Shield,
  X,
  RefreshCw,
} from "lucide-react";
import { useEmergencyStore, useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import type { EmergencyType } from "@/lib/types";
import ThemeToggle from "@/components/ThemeToggle";

const emergencyTypes = [
  { value: "cardiac", label: "Chest Pain / Cardiac", icon: Heart, color: "text-red-400" },
  { value: "accident", label: "Trauma / Accident", icon: Car, color: "text-orange-400" },
  { value: "breathing", label: "Breathing Distress", icon: Wind, color: "text-blue-400" },
  { value: "stroke", label: "Stroke Symptoms", icon: Brain, color: "text-indigo-400" },
  { value: "burn", label: "Severe Burns", icon: Flame, color: "text-amber-400" },
  { value: "poisoning", label: "Poisoning", icon: Skull, color: "text-emerald-400" },
  { value: "pregnancy", label: "Maternity Alert", icon: Baby, color: "text-rose-400" },
  { value: "other", label: "Other Urgent Care", icon: AlertTriangle, color: "text-zinc-400" },
];

const statusSteps = [
  { status: "pending", label: "Pending Approval", icon: AlertTriangle },
  { status: "accepted", label: "Staff Approved", icon: Building2 },
  { status: "ambulance_dispatched", label: "Unit Dispatched", icon: Ambulance },
  { status: "in_transit", label: "En Route", icon: Navigation },
  { status: "arrived", label: "Arrived", icon: CheckCircle2 },
];

export default function EmergencyPage() {
  const [step, setStep] = useState<"initial" | "form" | "tracking">("initial");
  const [emergencyType, setEmergencyType] = useState<EmergencyType>("cardiac");
  const [description, setDescription] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [location, setLocation] = useState({
    lat: 31.326,
    lng: 75.5762,
    address: "Jalandhar, Punjab (Default)",
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [panicTapCount, setPanicTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [nearestHospital, setNearestHospital] = useState<any>(null);
  const [loadingHospital, setLoadingHospital] = useState(false);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [loadingAmbulances, setLoadingAmbulances] = useState(false);
  const [assignedAmbulance, setAssignedAmbulance] = useState<any>(null);
  const [myActiveRequest, setMyActiveRequest] = useState<any>(null);
  const [cancelToken, setCancelToken] = useState<string>("");

  const { user, token } = useAuthStore();
  const { activeEmergency, setActiveEmergency } = useEmergencyStore();

  const [currentStatus, setCurrentStatus] = useState<string>("pending");
  const [eta, setEta] = useState(8);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (user) {
      setPatientName((prev) => prev || user.name || "");
      setPatientPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  useEffect(() => {
    if (!token) return;
    apiFetch("/api/emergency?patientId=me", { suppressAuthRedirect: true })
      .then((res) => {
        if (!res.ok) return;
        const list = res.data.emergencies || [];
        const active = list.find(
          (e: any) => !["completed", "cancelled"].includes(e.status)
        );
        if (active) {
          setMyActiveRequest(active);
        }
      })
      .catch(() => {});
  }, [token]);

  const fetchNearestHospital = async (lat: number, lng: number) => {
    setLoadingHospital(true);
    try {
      const response = await fetch("/api/hospitals/nearby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: lat, longitude: lng, radius: 5000 }),
      });

      const data = await response.json();
      if (data.success && data.hospitals && data.hospitals.length > 0) {
        setNearestHospital(data.hospitals[0]);
      }
    } catch (error) {
      console.error("Error fetching nearest hospital:", error);
    } finally {
      setLoadingHospital(false);
    }
  };

  const fetchNearbyAmbulances = async (lat: number, lng: number) => {
    setLoadingAmbulances(true);
    try {
      const response = await fetch("/api/ambulances/nearby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: lat, longitude: lng, radius: 10000 }),
      });

      const data = await response.json();
      if (data.success && data.ambulances) {
        setAmbulances(data.ambulances);
        if (data.ambulances.length > 0) {
          setAssignedAmbulance(data.ambulances[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching nearby ambulances:", error);
    } finally {
      setLoadingAmbulances(false);
    }
  };

  const detectLocation = useCallback(async (silentOrEvent?: boolean | React.MouseEvent) => {
    const isSilent = silentOrEvent === true;
    setIsLocating(true);
    setLocationError(null);

    const setDefaultLocation = async () => {
      const defaultLat = 31.326;
      const defaultLng = 75.5762;
      setLocation({
        lat: defaultLat,
        lng: defaultLng,
        address: "Jalandhar, Punjab (GPS fallback)",
      });
      setLocationError(null);
      await Promise.all([
        fetchNearestHospital(defaultLat, defaultLng),
        fetchNearbyAmbulances(defaultLat, defaultLng),
      ]);
      setIsLocating(false);
    };

    if (!("geolocation" in navigator)) {
      await setDefaultLocation();
      return;
    }

    const timeoutId = setTimeout(() => {
      void setDefaultLocation();
    }, 6000);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        clearTimeout(timeoutId);
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            { headers: { "User-Agent": "MedEmergency App" } }
          );
          const data = await response.json();

          let address = "Location detected";
          if (data.display_name) {
            const parts = data.display_name.split(", ");
            address = parts.slice(0, 4).join(", ");
          }

          setLocation({
            lat: latitude,
            lng: longitude,
            address,
          });
          setLocationError(null);

          await Promise.all([
            fetchNearestHospital(latitude, longitude),
            fetchNearbyAmbulances(latitude, longitude),
          ]);

          if (!isSilent) {
            toast.success("GPS location updated", { id: "sos-location", duration: 2200 });
          }
        } catch {
          setLocation({
            lat: latitude,
            lng: longitude,
            address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
          });
          setLocationError(null);
          await Promise.all([
            fetchNearestHospital(latitude, longitude),
            fetchNearbyAmbulances(latitude, longitude),
          ]);
        }
        setIsLocating(false);
      },
      () => {
        clearTimeout(timeoutId);
        void setDefaultLocation();
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    void detectLocation(true);
  }, [detectLocation]);

  const syncEmergencyTrackingState = useCallback(
    (emg: any) => {
      if (!emg) return;
      setActiveEmergency(emg);
      setMyActiveRequest(emg);
      setCurrentStatus(emg.status || "pending");
      if (typeof emg.estimatedArrival === "number") {
        setEta(emg.estimatedArrival);
      }
      if (emg.assignedHospitalId) {
        setNearestHospital(emg.assignedHospitalId);
      }
      if (emg.assignedAmbulance) {
        setAssignedAmbulance(emg.assignedAmbulance);
      } else if (emg.assignedAmbulanceId) {
        setAssignedAmbulance({
          vehicleNumber: emg.assignedAmbulanceId,
          driverName: "Assigned Driver",
          driverPhone: "108",
        });
      } else {
        setAssignedAmbulance(null);
      }

      const idx = statusSteps.findIndex((s) => s.status === emg.status);
      if (idx >= 0) {
        setProgress((idx / (statusSteps.length - 1)) * 100);
      } else if (emg.status === "completed") {
        setProgress(100);
      } else {
        setProgress(0);
      }
    },
    [setActiveEmergency]
  );

  useEffect(() => {
    if (step !== "tracking" || !activeEmergency?.id) return;

    const pollStatus = async () => {
      try {
        const res = await fetch(`/api/emergency?id=${encodeURIComponent(activeEmergency.id)}`);
        const data = await res.json();
        if (data.success && data.emergency) {
          syncEmergencyTrackingState(data.emergency);
        }
      } catch {
        // retry on next tick
      }
    };

    pollStatus();
    const interval = setInterval(pollStatus, 3000);
    return () => clearInterval(interval);
  }, [step, activeEmergency?.id, syncEmergencyTrackingState]);

  const handlePanicTap = () => {
    const now = Date.now();
    if (now - lastTapTime < 500) {
      const newCount = panicTapCount + 1;
      setPanicTapCount(newCount);
      if (newCount >= 5) {
        handleEmergencySubmit();
        setPanicTapCount(0);
      }
    } else {
      setPanicTapCount(1);
    }
    setLastTapTime(now);
  };

  const handleEmergencySubmit = async () => {
    const resolvedName = (patientName || user?.name || "Patient").trim();
    const resolvedPhone = (patientPhone || user?.phone || "+91-9876543210").trim();
    setIsSubmitting(true);

    try {
      const res = await apiFetch("/api/emergency", {
        method: "POST",
        suppressAuthRedirect: true,
        body: JSON.stringify({
          patientName: resolvedName,
          patientPhone: resolvedPhone,
          emergencyType,
          notes: description,
          location,
          assignedHospitalId: nearestHospital?.id,
        }),
      });
      if (!res.ok || !res.data.emergency) {
        toast.error(res.error || "Unable to submit SOS request");
        setIsSubmitting(false);
        return;
      }

      if (res.data.cancelToken) {
        setCancelToken(res.data.cancelToken);
      }
      syncEmergencyTrackingState(res.data.emergency);
      setStep("tracking");
      toast.success("SOS sent! Waiting for medical staff approval & ambulance dispatch.");
    } catch {
      toast.error("Failed to contact emergency server");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelEmergency = async () => {
    if (activeEmergency?.id) {
      await apiFetch("/api/emergency", {
        method: "PATCH",
        suppressAuthRedirect: true,
        body: JSON.stringify({
          id: activeEmergency.id,
          status: "cancelled",
          ...(cancelToken ? { cancelToken } : {}),
        }),
      }).catch(() => {});
    }
    setCancelToken("");
    setStep("initial");
    setActiveEmergency(null);
    setMyActiveRequest(null);
    setAssignedAmbulance(null);
    setCurrentStatus("pending");
    setProgress(0);
    setEta(8);
    toast.info("Emergency request cancelled");
  };

  const getCurrentStatusIndex = () => {
    if (currentStatus === "completed") return statusSteps.length - 1;
    const idx = statusSteps.findIndex((s) => s.status === currentStatus);
    return idx >= 0 ? idx : 0;
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 grid-pattern opacity-60 pointer-events-none" />
      <div className="absolute inset-0 radial-gradient pointer-events-none" />

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center">
                <Heart className="w-4 h-4 text-white" fill="currentColor" />
              </div>
              <span className="text-base font-bold tracking-tight">
                Med<span className="text-red-500">Emergency</span>
              </span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              SOS Dispatch
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
                Dashboard
              </Button>
            </Link>
            <ThemeToggle />
            <a href="tel:108">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <Phone className="w-3.5 h-3.5" />
                Call 108
              </Button>
            </a>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {/* Stage Indicator */}
        <div className="flex items-center justify-center gap-2 mb-8 text-xs font-mono">
          {[
            { id: "initial", label: "01 TRIGGER" },
            { id: "form", label: "02 TRIAGE" },
            { id: "tracking", label: "03 TRACKER" },
          ].map((item, i) => {
            const active = step === item.id;
            return (
              <div key={item.id} className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-md border transition-colors ${
                    active
                      ? "border-red-500/40 bg-red-500/10 text-red-400 font-semibold"
                      : "border-border bg-card/50 text-muted-foreground"
                  }`}
                >
                  {item.label}
                </span>
                {i < 2 && <span className="text-muted-foreground/40">/</span>}
              </div>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {step === "initial" && (
            <motion.div
              key="initial"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-2xl mx-auto text-center space-y-10"
            >
              <div>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-3">
                  Need <span className="text-gradient">Immediate Help?</span>
                </h1>
                <p className="text-sm sm:text-base text-muted-foreground max-w-lg mx-auto">
                  Press the dispatch button below to send an emergency SOS with your live GPS coordinates and nearest hospital routing.
                </p>
              </div>

              <div className="relative flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  <span className="absolute w-56 h-56 rounded-full border border-red-500/15 animate-ping" />
                  <span className="absolute w-52 h-52 rounded-full border border-red-500/25" />
                  <motion.button
                    onClick={() => setStep("form")}
                    onTouchStart={handlePanicTap}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    className="relative w-44 h-44 rounded-full bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center emergency-pulse cursor-pointer shadow-2xl shadow-red-600/35 border border-red-400/30"
                  >
                    <div className="text-center text-white">
                      <AlertTriangle className="w-10 h-10 mx-auto mb-1.5" />
                      <span className="text-xl font-extrabold tracking-wide block">
                        SEND SOS
                      </span>
                      <span className="text-[11px] uppercase tracking-widest text-red-100/80">
                        Tap to continue
                      </span>
                    </div>
                  </motion.button>
                </div>

                <p className="text-xs text-muted-foreground mt-6 font-mono">
                  Silent mode: tap 5 times rapidly on touch devices
                </p>

                {myActiveRequest && (
                  <div className="mt-6 w-full glass-card p-4 border-amber-500/30 bg-amber-500/[0.08] flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase text-amber-400">
                        Active SOS Request #{myActiveRequest.id}
                      </p>
                      <p className="text-sm font-semibold capitalize mt-0.5">
                        {myActiveRequest.status.replaceAll("_", " ")} • {myActiveRequest.emergencyType}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        syncEmergencyTrackingState(myActiveRequest);
                        setStep("tracking");
                      }}
                      className="rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold shrink-0"
                    >
                      Track Live Status
                    </Button>
                  </div>
                )}
              </div>

              {/* Readiness Telemetry Panel */}
              <div className="glass-card p-5 sm:p-6 text-left space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">Detected Location</p>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-secondary border border-border text-muted-foreground">
                        {isLocating ? "LOCATING" : "GPS READY"}
                      </span>
                    </div>
                    {isLocating ? (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Resolving GPS coordinates...
                      </p>
                    ) : locationError ? (
                      <div className="mt-0.5">
                        <p className="text-xs text-red-400">{locationError}</p>
                        <button
                          type="button"
                          onClick={detectLocation}
                          className="text-xs text-blue-400 hover:underline mt-1 cursor-pointer"
                        >
                          Retry Location Detection
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {location.address || "Location not available"}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={detectLocation}
                    disabled={isLocating}
                    aria-label="Refresh GPS location"
                    className="p-2 rounded-lg border border-border hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    {isLocating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-border/70">
                  <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/70">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1">
                      Nearest Receiving Hospital
                    </p>
                    {loadingHospital ? (
                      <p className="text-xs text-muted-foreground">Searching nearby...</p>
                    ) : nearestHospital ? (
                      <>
                        <p className="text-sm font-semibold truncate">{nearestHospital.name}</p>
                        <div className="flex items-center gap-2 mt-1 text-xs">
                          <span className="text-emerald-400 font-medium">
                            {nearestHospital.phone || "108"}
                          </span>
                          {typeof nearestHospital.totalBeds === "number" && (
                            <span className="text-muted-foreground">
                              • {nearestHospital.availableBeds ?? 0}/{nearestHospital.totalBeds} beds open
                            </span>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">No hospitals found nearby</p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/70">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground mb-1">
                      Nearby Fleet Readiness
                    </p>
                    {loadingAmbulances ? (
                      <p className="text-xs text-muted-foreground">Checking ambulances...</p>
                    ) : (
                      <>
                        <p className="text-sm font-semibold tabular-nums">
                          {ambulances.length} ambulance units in range
                        </p>
                        <p className="text-xs text-emerald-400 mt-1">
                          Ready for staff dispatch approval
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === "form" && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-2xl mx-auto"
            >
              <button
                type="button"
                onClick={() => setStep("initial")}
                className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground mb-5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to SOS Trigger
              </button>

              <div className="glass-card p-6 sm:p-8 space-y-6">
                <div className="border-b border-border/70 pb-4">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-red-400 mb-1">
                    Emergency Triage Form
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Select emergency category
                  </h2>
                </div>

                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 block">
                    Type of Emergency
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {emergencyTypes.map((type) => {
                      const selected = emergencyType === type.value;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => setEmergencyType(type.value as EmergencyType)}
                          className={`p-3.5 rounded-xl border transition-all text-left cursor-pointer ${
                            selected
                              ? "border-red-500 bg-red-500/10 ring-2 ring-red-500/20"
                              : "border-border bg-secondary/40 hover:bg-secondary/80"
                          }`}
                        >
                          <type.icon className={`w-5 h-5 mb-2 ${type.color}`} />
                          <p className="text-xs font-semibold leading-snug">{type.label}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="patientName"
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      Patient Name
                    </Label>
                    <Input
                      id="patientName"
                      placeholder="Full name"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="patientPhone"
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      Contact Phone
                    </Label>
                    <Input
                      id="patientPhone"
                      placeholder="+91-9876543210"
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      className="h-11 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="description"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Symptoms or Landmark Notes (Optional)
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Consciousness level, bleeding, floor/gate number, or known allergies..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-[96px] rounded-xl"
                  />
                </div>

                <div className="p-4 rounded-xl bg-secondary/45 border border-border flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Dispatch Location</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-1">
                      {location.address || "Detecting..."}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={detectLocation}
                    className="shrink-0"
                  >
                    Refresh GPS
                  </Button>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-500/[0.07] border border-amber-500/20 flex items-start gap-3">
                  <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <strong className="text-amber-300">Hospital staff alert:</strong> Your location, phone, and emergency category are forwarded immediately for ambulance dispatch approval.
                  </p>
                </div>

                <Button
                  onClick={handleEmergencySubmit}
                  disabled={isSubmitting || !location.address}
                  className="w-full h-12 rounded-xl bg-red-600 hover:bg-red-500 text-white text-base font-semibold shadow-lg shadow-red-600/20 gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending SOS Alert...
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      Confirm &amp; Dispatch SOS
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {step === "tracking" && (
            <motion.div
              key="tracking"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="max-w-3xl mx-auto space-y-5"
            >
              <div className="glass-card p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-border/70">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-red-500/15 border border-red-500/25 flex items-center justify-center text-red-400 shrink-0">
                      <Ambulance className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded bg-secondary border border-border text-muted-foreground">
                          SOS #{activeEmergency?.id}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Live polling (3s)
                        </span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold mt-1.5">
                        {currentStatus === "pending" && "Waiting for Medical Staff Approval"}
                        {currentStatus === "accepted" && "Approved by Hospital Staff"}
                        {currentStatus === "ambulance_dispatched" && "Ambulance Dispatched"}
                        {currentStatus === "in_transit" && "Ambulance Is On The Way"}
                        {currentStatus === "arrived" && "Ambulance Has Arrived"}
                        {currentStatus === "completed" && "Emergency Care Completed"}
                        {currentStatus === "cancelled" && "Emergency Request Cancelled"}
                      </h2>
                      {activeEmergency?.triageNotes && (
                        <p className="text-xs text-blue-300 mt-1.5">
                          Staff Note: {activeEmergency.triageNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="font-mono text-3xl font-bold text-red-400 tabular-nums">
                      {eta} <span className="text-sm font-normal text-muted-foreground">min</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">Estimated Arrival</div>
                  </div>
                </div>

                {/* Progress Track */}
                <div className="relative mb-8 pt-2">
                  <div className="absolute top-7 left-5 right-5 h-1 bg-border rounded-full">
                    <motion.div
                      className="h-full bg-gradient-to-r from-red-500 to-emerald-500 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.45 }}
                    />
                  </div>

                  <div className="relative flex justify-between">
                    {statusSteps.map((s, i) => {
                      const isActive = getCurrentStatusIndex() >= i;
                      const isCurrent = getCurrentStatusIndex() === i;
                      return (
                        <div key={s.status} className="flex flex-col items-center">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center z-10 border transition-all ${
                              isActive
                                ? "bg-emerald-600 border-emerald-400 text-white"
                                : "bg-card border-border text-muted-foreground"
                            } ${isCurrent ? "ring-4 ring-emerald-500/25" : ""}`}
                          >
                            <s.icon className="w-4 h-4" />
                          </div>
                          <span
                            className={`text-[11px] mt-2 text-center max-w-[78px] leading-tight ${
                              isActive ? "text-foreground font-medium" : "text-muted-foreground"
                            }`}
                          >
                            {s.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-secondary/40 border border-border">
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
                      <Building2 className="w-3.5 h-3.5 text-blue-400" />
                      Assigned Hospital
                    </div>
                    <p className="font-semibold text-sm">
                      {nearestHospital?.name || "General Hospital"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {nearestHospital?.address || "Nearby location"}
                    </p>
                    <a
                      href={`tel:${nearestHospital?.phone || "108"}`}
                      className="text-xs text-blue-400 hover:underline mt-2 inline-flex items-center gap-1 font-medium"
                    >
                      <Phone className="w-3 h-3" />
                      {nearestHospital?.phone || "Call 108"}
                    </a>
                  </div>

                  <div className="p-4 rounded-xl bg-secondary/40 border border-border">
                    <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
                      <Ambulance className="w-3.5 h-3.5 text-emerald-400" />
                      Ambulance Unit
                    </div>
                    {assignedAmbulance ||
                    currentStatus === "ambulance_dispatched" ||
                    currentStatus === "in_transit" ||
                    currentStatus === "arrived" ? (
                      <>
                        <p className="font-mono font-semibold text-sm">
                          {assignedAmbulance?.vehicleNumber || "Unit assigned"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Driver: {assignedAmbulance?.driverName || "Assigned by hospital"}
                        </p>
                        <a
                          href={`tel:${assignedAmbulance?.driverPhone || "108"}`}
                          className="text-xs text-emerald-400 hover:underline mt-2 inline-flex items-center gap-1 font-medium"
                        >
                          <Phone className="w-3 h-3" />
                          {assignedAmbulance?.driverPhone || "Call 108"}
                        </a>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-sm text-amber-400">
                          Pending Staff Dispatch
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Medical staff are reviewing your SOS request and assigning an ambulance unit.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="clinical-surface p-5 sm:p-6">
                <h3 className="text-sm font-semibold mb-3.5">While waiting for arrival</h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {[
                    "Stay calm and remain at your pinned GPS location",
                    "Keep your phone charged and ringer enabled",
                    "Unlock doors or alert building security if safe",
                    "Keep current medications and ID ready",
                  ].map((tip) => (
                    <div key={tip} className="flex items-start gap-2.5 text-xs text-muted-foreground">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a href="tel:108" className="flex-1">
                  <Button variant="outline" className="w-full h-11 rounded-xl gap-2">
                    <Phone className="w-4 h-4" />
                    Call National Helpline 108
                  </Button>
                </a>
                <Button
                  variant="outline"
                  onClick={handleCancelEmergency}
                  className="flex-1 h-11 rounded-xl gap-2 border-red-500/30 text-red-400 hover:bg-red-500/10"
                >
                  <X className="w-4 h-4" />
                  Cancel SOS Request
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
