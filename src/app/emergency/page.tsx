"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  MapPin,
  Phone,
  HeartPulse,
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
  Clock,
} from "lucide-react";
import { useEmergencyStore, useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import type { EmergencyType } from "@/lib/types";
import ThemeToggle from "@/components/ThemeToggle";
import { ClinicalMap, type MapMarker } from "@/components/map/ClinicalMap";

const emergencyTypes = [
  { value: "cardiac", label: "Chest Pain / Cardiac", icon: HeartPulse },
  { value: "accident", label: "Trauma / Accident", icon: Car },
  { value: "breathing", label: "Breathing Distress", icon: Wind },
  { value: "stroke", label: "Stroke Symptoms", icon: Brain },
  { value: "burn", label: "Severe Burns", icon: Flame },
  { value: "poisoning", label: "Poisoning", icon: Skull },
  { value: "pregnancy", label: "Maternity Alert", icon: Baby },
  { value: "other", label: "Other Urgent Care", icon: AlertTriangle },
];

const statusSteps = [
  { status: "pending", label: "Pending Review", icon: AlertTriangle },
  { status: "accepted", label: "Staff Approved", icon: Building2 },
  { status: "ambulance_dispatched", label: "Unit Assigned", icon: Ambulance },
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
    address: "Jalandhar, Punjab (Default reference)",
  });
  const [gpsStatus, setGpsStatus] = useState<"detecting" | "locked" | "fallback">("detecting");
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [panicTapCount, setPanicTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
  const [nearestHospital, setNearestHospital] = useState<any>(null);
  const [loadingHospital, setLoadingHospital] = useState(false);
  const [assignedAmbulance, setAssignedAmbulance] = useState<any>(null);
  const [myActiveRequest, setMyActiveRequest] = useState<any>(null);
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [cancelToken, setCancelToken] = useState<string>("");
  const [currentStatus, setCurrentStatus] = useState<string>("pending");
  const [staffEta, setStaffEta] = useState<number | null>(null);

  const { user, token } = useAuthStore();
  const { activeEmergency, setActiveEmergency } = useEmergencyStore();

  useEffect(() => {
    if (user) {
      setPatientName((prev) => prev || user.name || "");
      setPatientPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const loadEmergencyHistory = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch("/api/emergency?patientId=me", { suppressAuthRedirect: true });
      if (!res.ok) return;
      const list = res.data.emergencies || [];
      setHistoryList(list);
      const active = list.find((e: any) => !["completed", "cancelled"].includes(e.status));
      if (active) {
        setMyActiveRequest(active);
      }
    } catch {
      // ignore background error
    }
  }, [token]);

  useEffect(() => {
    void loadEmergencyHistory();
  }, [loadEmergencyHistory]);

  const fetchNearestHospital = async (lat: number, lng: number) => {
    setLoadingHospital(true);
    try {
      const response = await fetch("/api/hospitals/nearby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: lat, longitude: lng, radius: 10000 }),
      });
      const data = await response.json();
      if (data.success && data.hospitals && data.hospitals.length > 0) {
        setNearestHospital(data.hospitals[0]);
      }
    } catch {
      // keep fallback state
    } finally {
      setLoadingHospital(false);
    }
  };

  const detectLocation = useCallback(async (isSilent = false) => {
    setIsLocating(true);
    setGpsStatus("detecting");

    const applyFallback = async () => {
      const defaultLat = 31.326;
      const defaultLng = 75.5762;
      setLocation((prev) => ({
        lat: defaultLat,
        lng: defaultLng,
        address: prev.address.includes("GPS fallback")
          ? prev.address
          : "Jalandhar, Punjab (GPS unavailable)",
      }));
      setGpsStatus("fallback");
      await fetchNearestHospital(defaultLat, defaultLng);
      setIsLocating(false);
    };

    if (!("geolocation" in navigator)) {
      await applyFallback();
      return;
    }

    const timeoutId = setTimeout(() => {
      void applyFallback();
    }, 6000);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        clearTimeout(timeoutId);
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );
          const data = await response.json();
          const addr = data?.display_name
            ? data.display_name.split(", ").slice(0, 4).join(", ")
            : `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

          setLocation({ lat: latitude, lng: longitude, address: addr });
          setGpsStatus("locked");
          await fetchNearestHospital(latitude, longitude);
          if (!isSilent) {
            toast.success("GPS coordinates locked.");
          }
        } catch {
          setLocation({
            lat: latitude,
            lng: longitude,
            address: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
          });
          setGpsStatus("locked");
          await fetchNearestHospital(latitude, longitude);
        }
        setIsLocating(false);
      },
      () => {
        clearTimeout(timeoutId);
        void applyFallback();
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
      setStaffEta(
        typeof emg.estimatedArrival === "number" &&
          ["accepted", "ambulance_dispatched", "in_transit", "arrived"].includes(emg.status)
          ? emg.estimatedArrival
          : null
      );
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
        // retry on next interval
      }
    };

    void pollStatus();
    const interval = setInterval(pollStatus, 4000);
    return () => clearInterval(interval);
  }, [step, activeEmergency?.id, syncEmergencyTrackingState]);

  const handlePanicTap = () => {
    const now = Date.now();
    if (now - lastTapTime < 500) {
      const nextCount = panicTapCount + 1;
      setPanicTapCount(nextCount);
      if (nextCount >= 5) {
        void handleEmergencySubmit();
        setPanicTapCount(0);
      }
    } else {
      setPanicTapCount(1);
    }
    setLastTapTime(now);
  };

  const handleEmergencySubmit = async () => {
    const resolvedName = (patientName || user?.name || "").trim();
    const resolvedPhone = (patientPhone || user?.phone || "").trim();
    if (!resolvedName || !resolvedPhone) {
      setStep("form");
      toast.error("Please confirm your contact name and phone number before submitting.");
      return;
    }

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
        toast.error(res.error || "Unable to submit emergency request");
        setIsSubmitting(false);
        return;
      }

      if (res.data.cancelToken) {
        setCancelToken(res.data.cancelToken);
      }
      syncEmergencyTrackingState(res.data.emergency);
      setStep("tracking");
      void loadEmergencyHistory();
      toast.success("Emergency request submitted for staff review.");
    } catch {
      toast.error("Failed to reach emergency server");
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
    setStaffEta(null);
    void loadEmergencyHistory();
    toast.info("Emergency request cancelled");
  };

  const getCurrentStatusIndex = () => {
    if (currentStatus === "completed") return statusSteps.length - 1;
    const idx = statusSteps.findIndex((s) => s.status === currentStatus);
    return idx >= 0 ? idx : 0;
  };

  const mapMarkers: MapMarker[] = useMemo(() => {
    const items: MapMarker[] = [
      {
        id: "patient-gps",
        lat: location.lat,
        lng: location.lng,
        title: "Emergency Request Location",
        subtitle: location.address,
        tone: "patient",
      },
    ];
    if (
      nearestHospital &&
      typeof nearestHospital.latitude === "number" &&
      typeof nearestHospital.longitude === "number"
    ) {
      items.push({
        id: `hosp-${nearestHospital.id}`,
        lat: nearestHospital.latitude,
        lng: nearestHospital.longitude,
        title: nearestHospital.name,
        subtitle: `${nearestHospital.availableBeds ?? 0} beds open`,
        tone: "hospital",
      });
    }
    if (
      assignedAmbulance?.currentLocation &&
      typeof assignedAmbulance.currentLocation.lat === "number" &&
      typeof assignedAmbulance.currentLocation.lng === "number"
    ) {
      items.push({
        id: `amb-${assignedAmbulance.vehicleNumber}`,
        lat: assignedAmbulance.currentLocation.lat,
        lng: assignedAmbulance.currentLocation.lng,
        title: `Unit ${assignedAmbulance.vehicleNumber}`,
        subtitle: assignedAmbulance.driverName,
        tone: "ambulance",
      });
    }
    return items;
  }, [location, nearestHospital, assignedAmbulance]);

  const progressPct =
    currentStatus === "completed"
      ? 100
      : Math.round((getCurrentStatusIndex() / (statusSteps.length - 1)) * 100);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
                <HeartPulse className="w-4 h-4" />
              </div>
              <span className="text-base font-bold tracking-tight">MedEmergency</span>
            </Link>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-red-600/10 border border-red-600/25 text-red-700 dark:text-red-400 text-[11px] font-semibold">
              Emergency Request
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm" className="hidden sm:inline-flex rounded-lg">
                Patient Portal
              </Button>
            </Link>
            <ThemeToggle />
            <a href="tel:108">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 rounded-lg border-red-600/35 text-red-700 dark:text-red-400"
              >
                <Phone className="w-3.5 h-3.5" />
                Call 108
              </Button>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return Home
          </Link>

          <div className="inline-flex items-center gap-1.5 p-1 rounded-lg bg-secondary border border-border text-xs font-mono">
            {[
              { key: "initial", label: "01 SOS" },
              { key: "form", label: "02 DETAILS" },
              { key: "tracking", label: "03 STATUS" },
            ].map((stage) => {
              const active = step === stage.key;
              return (
                <span
                  key={stage.key}
                  className={`px-2.5 py-1 rounded-md ${
                    active ? "bg-card text-foreground font-semibold" : "text-muted-foreground"
                  }`}
                >
                  {stage.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* STAGE 1: INITIAL TRIGGER */}
        {step === "initial" && (
          <div className="space-y-6">
            {myActiveRequest && !["completed", "cancelled"].includes(myActiveRequest.status) && (
              <div className="clinical-surface p-5 border-red-600/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-400 mb-1">
                    <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                    ACTIVE EMERGENCY REQUEST (#{myActiveRequest.id})
                  </div>
                  <p className="text-sm font-semibold capitalize">
                    Status: {String(myActiveRequest.status).replaceAll("_", " ")}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {myActiveRequest.assignedAmbulanceId
                      ? `Ambulance assigned: ${myActiveRequest.assignedAmbulanceId}`
                      : "Pending clinical staff review and dispatch"}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    syncEmergencyTrackingState(myActiveRequest);
                    setStep("tracking");
                  }}
                  className="rounded-lg bg-red-600 hover:bg-red-700 text-white shrink-0"
                >
                  Open Request Status
                </Button>
              </div>
            )}

            <div className="clinical-surface p-6 sm:p-10 text-center space-y-6">
              <div className="space-y-2 max-w-lg mx-auto">
                <p className="font-mono text-xs uppercase tracking-widest text-red-700 dark:text-red-400">
                  Emergency Ambulance Coordination
                </p>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  Request urgent dispatch
                </h1>
                <p className="text-sm text-muted-foreground">
                  Send your location and clinical summary directly to on-duty hospital staff, or call 108 by phone immediately.
                </p>
              </div>

              <div className="flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={() => setStep("form")}
                  aria-label="Open emergency request form"
                  className="w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white flex flex-col items-center justify-center transition-all cursor-pointer emergency-pulse border-4 border-red-200 dark:border-red-900/60"
                >
                  <AlertTriangle className="w-11 h-11 mb-2" />
                  <span className="text-2xl font-extrabold tracking-wide">SOS</span>
                  <span className="text-[11px] font-medium opacity-95 mt-0.5">
                    Tap for triage form
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePanicTap}
                  className="px-4 py-2 rounded-lg bg-secondary border border-border text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 inline mr-1.5 text-red-600" />
                  Silent SOS Mode: Tap 5 times rapidly ({panicTapCount}/5)
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-left pt-4 border-t border-border">
                <div className="p-4 rounded-xl bg-secondary border border-border flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        {gpsStatus === "locked" ? "GPS Locked" : "Location Reference"}
                      </p>
                      <p className="text-sm font-medium truncate mt-0.5">{location.address}</p>
                      <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                        {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void detectLocation(false)}
                    disabled={isLocating}
                    aria-label="Refresh GPS location"
                    className="p-2 rounded-md border border-border bg-card hover:bg-background cursor-pointer shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLocating ? "animate-spin" : ""}`} />
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-secondary border border-border flex items-start gap-3">
                  <Building2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Nearest Receiving Hospital
                    </p>
                    {loadingHospital ? (
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Checking nearby hospitals...
                      </p>
                    ) : (
                      <>
                        <p className="text-sm font-medium truncate mt-0.5">
                          {nearestHospital?.name || "Regional Emergency Network"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {nearestHospital?.availableBeds !== undefined
                            ? `${nearestHospital.availableBeds} open beds`
                            : "Emergency room available"}
                          {nearestHospital?.distance ? ` | ${nearestHospital.distance} km` : ""}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <ClinicalMap
                center={[location.lat, location.lng]}
                zoom={13}
                markers={mapMarkers}
                heightClass="h-60"
              />
            </div>
          </div>
        )}

        {/* STAGE 2: INCIDENT DETAILS FORM */}
        {step === "form" && (
          <div className="clinical-surface p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-red-700 dark:text-red-400">
                  Step 02
                </p>
                <h2 className="text-2xl font-bold tracking-tight mt-0.5">
                  Incident &amp; Patient Details
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Submitted details appear immediately in the medical staff emergency queue.
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setStep("initial")} aria-label="Close form">
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-2.5">
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Emergency Category
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {emergencyTypes.map((item) => {
                  const selected = emergencyType === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setEmergencyType(item.value as EmergencyType)}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        selected
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-secondary border-border hover:border-foreground/30"
                      }`}
                    >
                      <item.icon
                        className={`w-4 h-4 mb-2 ${
                          selected ? "text-white" : "text-red-700 dark:text-red-400"
                        }`}
                      />
                      <div className="text-xs font-medium leading-tight">{item.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="sos-name" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Patient Name *
                </Label>
                <Input
                  id="sos-name"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Full name"
                  className="h-11 rounded-lg"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sos-phone" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Contact Phone *
                </Label>
                <Input
                  id="sos-phone"
                  type="tel"
                  required
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  placeholder="+91-9876543210"
                  className="h-11 rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="sos-address" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pickup Address / Landmark
                </Label>
                <button
                  type="button"
                  onClick={() => void detectLocation(false)}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  Re-detect GPS
                </button>
              </div>
              <Input
                id="sos-address"
                value={location.address}
                onChange={(e) => setLocation((prev) => ({ ...prev, address: e.target.value }))}
                placeholder="Street, sector, building or landmark"
                className="h-11 rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sos-notes" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Clinical Notes / Allergies (Optional)
              </Label>
              <Textarea
                id="sos-notes"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Breathing status, injuries, allergies, gate instructions"
                className="rounded-lg"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button variant="outline" onClick={() => setStep("initial")} className="h-11 rounded-lg sm:flex-1">
                Back
              </Button>
              <Button
                onClick={() => void handleEmergencySubmit()}
                disabled={isSubmitting}
                className="h-11 rounded-lg sm:flex-[2] bg-red-600 hover:bg-red-700 text-white font-semibold gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Request...
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    Submit Emergency Request
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* STAGE 3: CONFIRMED REQUEST STATUS (Strictly Staff-Backed State) */}
        {step === "tracking" && (
          <div className="space-y-5">
            <div className="clinical-surface p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-5">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary mb-2">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    Request #{activeEmergency?.id} | Live Server Status
                  </div>
                  <h2 className="text-2xl font-bold capitalize">
                    {currentStatus.replaceAll("_", " ")}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {currentStatus === "pending"
                      ? "Your request is queued for immediate triage by on-duty clinical staff."
                      : `Last status update synced from hospital dispatch queue.`}
                  </p>
                </div>

                {staffEta !== null && (
                  <div className="px-4 py-3 rounded-lg bg-secondary border border-border text-right shrink-0">
                    <div className="font-mono text-2xl font-bold text-primary tabular-nums">
                      {staffEta} min
                    </div>
                    <div className="text-xs text-muted-foreground">Staff-reported ETA</div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                  <span>DISPATCH PROGRESS</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {statusSteps.map((s, idx) => {
                    const active = idx <= getCurrentStatusIndex();
                    return (
                      <div key={s.status} className="text-center space-y-1.5">
                        <div
                          className={`w-8 h-8 rounded-lg mx-auto flex items-center justify-center border ${
                            active
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-secondary text-muted-foreground border-border"
                          }`}
                        >
                          <s.icon className="w-4 h-4" />
                        </div>
                        <p className={`text-[11px] leading-tight ${active ? "font-semibold" : "text-muted-foreground"}`}>
                          {s.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Assigned Ambulance Unit
                  </p>
                  {assignedAmbulance ? (
                    <>
                      <p className="text-base font-bold font-mono">{assignedAmbulance.vehicleNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        Driver: {assignedAmbulance.driverName} | {assignedAmbulance.driverPhone}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No vehicle assigned yet. Hospital coordinator will confirm assignment shortly.
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-secondary border border-border space-y-2">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Receiving Hospital
                  </p>
                  <p className="text-base font-bold">{nearestHospital?.name || "Triage Queue"}</p>
                  <p className="text-xs text-muted-foreground">
                    {nearestHospital?.phone || "108 Helpline"} |{" "}
                    {nearestHospital?.address || location.address}
                  </p>
                </div>
              </div>

              <ClinicalMap
                center={[location.lat, location.lng]}
                zoom={13}
                markers={mapMarkers}
                heightClass="h-64"
              />

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a href={`tel:${assignedAmbulance?.driverPhone || "108"}`} className="sm:flex-1">
                  <Button className="w-full h-11 rounded-lg gap-2">
                    <Phone className="w-4 h-4" />
                    Call {assignedAmbulance ? "Assigned Driver" : "108 Helpline"}
                  </Button>
                </a>
                {!["completed", "cancelled"].includes(currentStatus) && (
                  <Button
                    variant="outline"
                    onClick={() => void handleCancelEmergency()}
                    className="h-11 rounded-lg border-red-600/35 text-red-700 dark:text-red-400"
                  >
                    Cancel Request
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Emergency History for Authenticated Users */}
        {historyList.length > 0 && (
          <section className="clinical-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <h2 className="text-base font-bold">Your Emergency Request History</h2>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {historyList.length} recorded
              </span>
            </div>

            <div className="divide-y divide-border">
              {historyList.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <div className="font-semibold capitalize">
                      #{item.id} {item.emergencyType} ({String(item.status).replaceAll("_", " ")})
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.location?.address || "Recorded location"}
                      {item.assignedHospitalId?.name ? ` | ${item.assignedHospitalId.name}` : ""}
                      {item.assignedAmbulanceId ? ` | Unit ${item.assignedAmbulanceId}` : ""}
                    </p>
                  </div>
                  {!["completed", "cancelled"].includes(item.status) && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-md text-xs shrink-0"
                      onClick={() => {
                        syncEmergencyTrackingState(item);
                        setStep("tracking");
                      }}
                    >
                      View Status
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
