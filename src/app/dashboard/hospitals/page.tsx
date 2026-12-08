"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  MapPin,
  Star,
  Phone,
  Loader2,
  Navigation,
  Search,
  BedDouble,
  CalendarCheck,
  X,
  IndianRupee,
  Car,
  Footprints,
  ExternalLink,
  Clock,
  LocateFixed,
  Copy,
  Route as RouteIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClinicalMap } from "@/components/map/ClinicalMap";
import { useAuthStore } from "@/lib/store";
import { apiFetch } from "@/lib/api";
import type { Hospital, BedBooking, WardRates, WardType, HospitalDirections } from "@/lib/types";
import { toast } from "sonner";

type DirectionsTarget = {
  id?: string;
  name: string;
  address?: string;
  phone?: string;
  latitude: number;
  longitude: number;
  hospitalRef?: Hospital;
};

const DEFAULT_WARD_RATES: WardRates = {
  general: 1500,
  oxygen: 3000,
  emergency: 4500,
  icu: 8000,
};

const WARD_OPTIONS: { value: WardType; label: string; shortLabel: string; subtitle: string }[] = [
  { value: "general", label: "General Ward", shortLabel: "General", subtitle: "Standard monitored bed" },
  { value: "oxygen", label: "Oxygen Support Bed", shortLabel: "Oxygen", subtitle: "Continuous O2 pipeline" },
  { value: "emergency", label: "Emergency / ER Bed", shortLabel: "ER Bed", subtitle: "Acute triage & trauma bay" },
  { value: "icu", label: "ICU Bed", shortLabel: "ICU", subtitle: "Critical care & ventilator ready" },
];

const formatInr = (value?: number | null): string =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.max(0, Math.round(value ?? 0)));

const getHospitalRates = (hospital?: Partial<Hospital> | null): WardRates => ({
  general: hospital?.wardRates?.general ?? DEFAULT_WARD_RATES.general,
  oxygen: hospital?.wardRates?.oxygen ?? DEFAULT_WARD_RATES.oxygen,
  emergency: hospital?.wardRates?.emergency ?? DEFAULT_WARD_RATES.emergency,
  icu: hospital?.wardRates?.icu ?? DEFAULT_WARD_RATES.icu,
});

const getStartingRate = (hospital?: Partial<Hospital> | null): number => {
  if (typeof hospital?.startingBedPriceInr === "number") return hospital.startingBedPriceInr;
  const rates = getHospitalRates(hospital);
  return Math.min(rates.general, rates.oxygen, rates.emergency, rates.icu);
};

export default function HospitalsPage() {
  const { user, token } = useAuthStore();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [bookings, setBookings] = useState<BedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchRadius, setSearchRadius] = useState(5000);
  const [sortBy, setSortBy] = useState<"nearest" | "price_asc" | "beds_desc">("nearest");
  const [bookingHospital, setBookingHospital] = useState<Hospital | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [directionsTarget, setDirectionsTarget] = useState<DirectionsTarget | null>(null);
  const [directionsData, setDirectionsData] = useState<HospitalDirections | null>(null);
  const [directionsMode, setDirectionsMode] = useState<"driving" | "walking">("driving");
  const [loadingDirections, setLoadingDirections] = useState(false);
  const directionsRef = useRef<HTMLDivElement | null>(null);
  const [bookingForm, setBookingForm] = useState({
    patientName: "",
    patientPhone: "",
    wardType: "general" as WardType,
    estimatedDays: 1,
    admissionDate: new Date().toISOString().split("T")[0],
    notes: "",
  });

  useEffect(() => {
    if (user) {
      setBookingForm((prev) => ({
        ...prev,
        patientName: prev.patientName || user.name || "",
        patientPhone: prev.patientPhone || user.phone || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    fetchNearbyHospitals();
    if (token) {
      fetchBedBookings();
    } else {
      setBookings([]);
    }
  }, [token]);

  const fetchBedBookings = async () => {
    if (!token) return;
    const res = await apiFetch("/api/bed-bookings");
    if (res.ok && res.data.success) setBookings(res.data.bookings || []);
  };

  const fetchDirectoryFallback = async () => {
    try {
      const response = await fetch("/api/hospitals");
      const data = await response.json();
      setHospitals(data.hospitals || []);
    } catch (err) {
      console.error("Failed to fetch directory hospitals:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNearbyHospitals = async () => {
    setLoading(true);
    if (!navigator.geolocation) {
      await fetchDirectoryFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        try {
          const response = await fetch("/api/hospitals/nearby", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              radius: searchRadius,
            }),
          });
          const data = await response.json();
          if (data.success) {
            setHospitals(data.hospitals || []);
          }
        } catch (error) {
          console.error("Failed to fetch hospitals:", error);
          await fetchDirectoryFallback();
        } finally {
          setLoading(false);
        }
      },
      async () => {
        await fetchDirectoryFallback();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleBookBedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingHospital) return;
    setSubmittingBooking(true);
    try {
      const res = await apiFetch("/api/bed-bookings", {
        method: "POST",
        body: JSON.stringify({
          hospitalId: bookingHospital.id,
          ...bookingForm,
        }),
      });
      if (res.ok && res.data.success) {
        toast.success(`Bed ${res.data.booking.bookingCode} reserved at ${bookingHospital.name}!`);
        setHospitals((prev) =>
          prev.map((h) => (String(h.id) === String(res.data.hospital.id) ? { ...h, ...res.data.hospital } : h))
        );
        setBookings((prev) => [res.data.booking, ...prev]);
        setBookingHospital(null);
      } else {
        toast.error(res.error || "Could not book bed");
      }
    } catch {
      toast.error("Failed to reserve bed");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      const res = await apiFetch("/api/bed-bookings", {
        method: "PATCH",
        body: JSON.stringify({ id: bookingId, status: "cancelled" }),
      });
      if (res.ok && res.data.success) {
        toast.info("Reservation cancelled and bed restored");
        setBookings((prev) =>
          prev.map((b) => (String(b.id) === String(bookingId) ? res.data.booking : b))
        );
        setHospitals((prev) =>
          prev.map((h) => (String(h.id) === String(res.data.hospital.id) ? { ...h, ...res.data.hospital } : h))
        );
      } else {
        toast.error(res.error || "Could not cancel reservation");
      }
    } catch {
      toast.error("Failed to cancel reservation");
    }
  };

  const sortedHospitals = useMemo(() => {
    const list = [...hospitals];
    if (sortBy === "price_asc") {
      list.sort((a, b) => getStartingRate(a) - getStartingRate(b));
    } else if (sortBy === "beds_desc") {
      list.sort((a, b) => (b.availableBeds ?? 0) - (a.availableBeds ?? 0));
    }
    return list;
  }, [hospitals, sortBy]);

  const activeHospitalRates = getHospitalRates(bookingHospital);
  const selectedDailyRate = activeHospitalRates[bookingForm.wardType] ?? activeHospitalRates.general;
  const safeEstimatedDays = Math.min(30, Math.max(1, Number(bookingForm.estimatedDays) || 1));
  const estimatedBookingTotal = selectedDailyRate * safeEstimatedDays;

  const fetchDirectionsRoute = async (
    target: DirectionsTarget,
    modeOverride?: "driving" | "walking",
    originOverride?: { lat: number; lng: number } | null
  ) => {
    const activeMode = modeOverride ?? directionsMode;
    const activeOrigin = originOverride !== undefined ? originOverride : userCoords;
    setLoadingDirections(true);
    try {
      const response = await fetch("/api/hospitals/directions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hospitalId: target.id && /^\d+$/.test(String(target.id)) ? target.id : undefined,
          destLat: target.latitude,
          destLng: target.longitude,
          destName: target.name,
          destAddress: target.address || "",
          destPhone: target.phone || "",
          originLat: activeOrigin?.lat,
          originLng: activeOrigin?.lng,
          mode: activeMode,
        }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setDirectionsData(data);
      } else {
        toast.error(data.error || "Could not load hospital directions");
      }
    } catch {
      toast.error("Unable to fetch route right now");
    } finally {
      setLoadingDirections(false);
    }
  };

  const openDirectionsPanel = async (target: DirectionsTarget) => {
    setDirectionsTarget(target);
    setDirectionsData(null);
    setTimeout(() => {
      directionsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    await fetchDirectionsRoute(target, directionsMode, userCoords);
  };

  const handleUseMyGpsForRoute = () => {
    if (!directionsTarget || !navigator.geolocation) {
      toast.error("GPS geolocation is unavailable in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextOrigin = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(nextOrigin);
        toast.success("Route updated with your live GPS location");
        await fetchDirectionsRoute(directionsTarget, directionsMode, nextOrigin);
      },
      () => {
        toast.error("Could not access GPS permission; showing reference route");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const openBookingDirections = (booking: BedBooking) => {
    const matchedHospital = hospitals.find((h) => String(h.id) === String(booking.hospitalId));
    const lat = booking.hospitalLatitude ?? matchedHospital?.latitude;
    const lng = booking.hospitalLongitude ?? matchedHospital?.longitude;
    if (typeof lat !== "number" || typeof lng !== "number") {
      toast.error("Coordinates unavailable for this hospital");
      return;
    }
    void openDirectionsPanel({
      id: booking.hospitalId,
      name: booking.hospitalName,
      address: booking.hospitalAddress || matchedHospital?.address,
      phone: booking.hospitalPhone || matchedHospital?.phone,
      latitude: lat,
      longitude: lng,
      hospitalRef: matchedHospital,
    });
  };

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold mb-2">Hospitals &amp; Live Bed Booking</h1>
            <p className="text-muted-foreground">
              Compare per-day ward tariffs, check live bed capacity, and reserve ICU, Oxygen, ER, or General beds in real time
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm text-muted-foreground">Sort:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "nearest" | "price_asc" | "beds_desc")}
              className="px-3 py-2 rounded-lg bg-card border border-border text-sm text-foreground focus:outline-none"
            >
              <option value="nearest">Nearest First</option>
              <option value="price_asc">Lowest Tariff First</option>
              <option value="beds_desc">Most Beds Free</option>
            </select>
            <label className="text-sm text-muted-foreground ml-1">Radius:</label>
            <select
              value={searchRadius}
              onChange={(e) => {
                setSearchRadius(Number(e.target.value));
                fetchNearbyHospitals();
              }}
              className="px-3 py-2 rounded-lg bg-card border border-border text-sm text-foreground focus:outline-none"
            >
              <option value={2000}>2 km</option>
              <option value={5000}>5 km</option>
              <option value={10000}>10 km</option>
              <option value={20000}>20 km</option>
            </select>
            <Button onClick={fetchNearbyHospitals} variant="outline" className="rounded-lg gap-2">
              <Search className="w-4 h-4" />
              Refresh
            </Button>
          </div>
        </div>
      </motion.div>

      {!loading && hospitals.length > 0 && !directionsTarget && (
        <div className="clinical-surface p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-mono uppercase tracking-wider text-primary font-semibold">
              Live Hospital Network Map ({sortedHospitals.length} centers)
            </span>
            <span>Select any hospital pin for bed count and details</span>
          </div>
          <ClinicalMap
            center={[userCoords?.lat ?? hospitals[0].latitude ?? 31.326, userCoords?.lng ?? hospitals[0].longitude ?? 75.5762]}
            zoom={12}
            markers={[
              ...(userCoords
                ? [
                    {
                      id: "user-gps",
                      lat: userCoords.lat,
                      lng: userCoords.lng,
                      title: "Your Location",
                      tone: "patient" as const,
                    },
                  ]
                : []),
              ...sortedHospitals
                .filter((h) => typeof h.latitude === "number" && typeof h.longitude === "number")
                .map((h) => ({
                  id: String(h.id),
                  lat: h.latitude,
                  lng: h.longitude,
                  title: h.name,
                  subtitle: `${h.availableBeds ?? 0}/${h.totalBeds ?? 0} beds free`,
                  tone: "hospital" as const,
                })),
            ]}
            heightClass="h-64"
          />
        </div>
      )}

      {directionsTarget && (
        <div ref={directionsRef} className="clinical-surface p-6 border-primary/35 space-y-5 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-secondary border border-border text-primary text-xs font-medium mb-2">
                <RouteIcon className="w-3.5 h-3.5" />
                In-App Navigation &amp; Route Guide
              </div>
              <h2 className="text-xl font-bold">{directionsTarget.name}</h2>
              {directionsTarget.address && (
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  {directionsTarget.address}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-secondary border border-border p-1">
                <button
                  type="button"
                  onClick={() => {
                    setDirectionsMode("driving");
                    void fetchDirectionsRoute(directionsTarget, "driving", userCoords);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    directionsMode === "driving"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Car className="w-3.5 h-3.5" />
                  Drive
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDirectionsMode("walking");
                    void fetchDirectionsRoute(directionsTarget, "walking", userCoords);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    directionsMode === "walking"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" />
                  Walk
                </button>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleUseMyGpsForRoute}
                className="rounded-xl gap-1.5 text-xs"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Use My GPS
              </Button>
              <button
                type="button"
                aria-label="Close directions"
                onClick={() => {
                  setDirectionsTarget(null);
                  setDirectionsData(null);
                }}
                className="p-2 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {loadingDirections && !directionsData ? (
            <div className="flex items-center justify-center py-12 gap-3 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
              Calculating best route to hospital...
            </div>
          ) : directionsData ? (
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5 p-3.5 rounded-xl bg-white/5 border border-white/10">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-semibold tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {directionsData.durationMinutes} min ({directionsData.mode})
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-300 text-xs font-semibold tabular-nums">
                    <Navigation className="w-3.5 h-3.5" />
                    {directionsData.distanceKm} km &bull; {directionsData.bearing}
                  </span>
                  <span className="text-[11px] text-muted-foreground ml-auto">
                    {directionsData.originSource === "gps" ? "From your live GPS" : "From city reference"} &bull;{" "}
                    {directionsData.provider === "osrm" ? "Road Turn-by-Turn" : "Estimated Route"}
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto pr-1 space-y-2">
                  {directionsData.steps.map((step) => (
                    <div
                      key={step.index}
                      className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/10"
                    >
                      <span className="w-6 h-6 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5 tabular-nums">
                        {step.index}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-foreground">{step.instruction}</div>
                        <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-2">
                          {step.streetName && <span>{step.streetName}</span>}
                          {step.distanceMeters > 0 && (
                            <span className="tabular-nums text-blue-300">{step.distanceText}</span>
                          )}
                          {step.durationMinutes > 0 && (
                            <span className="tabular-nums">&bull; ~{step.durationMinutes} min</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3">
                <ClinicalMap
                  center={[directionsTarget.latitude, directionsTarget.longitude]}
                  zoom={13}
                  markers={[
                    {
                      id: "origin",
                      lat: directionsData.origin.lat,
                      lng: directionsData.origin.lng,
                      title: directionsData.originSource === "gps" ? "Your Location" : "City Reference",
                      tone: "patient",
                    },
                    {
                      id: "dest",
                      lat: directionsTarget.latitude,
                      lng: directionsTarget.longitude,
                      title: directionsTarget.name,
                      subtitle: directionsTarget.address,
                      tone: "hospital",
                    },
                  ]}
                  routeCoordinates={directionsData.routeCoordinates || []}
                  heightClass="h-60"
                />

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={directionsData.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex"
                  >
                    <Button type="button" size="sm" variant="outline" className="w-full rounded-lg gap-1.5">
                      <ExternalLink className="w-3.5 h-3.5" />
                      Google Maps
                    </Button>
                  </a>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `${directionsTarget.latitude.toFixed(5)}, ${directionsTarget.longitude.toFixed(5)}`
                      );
                      toast.success("Hospital coordinates copied");
                    }}
                    className="rounded-lg gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy GPS
                  </Button>
                  {directionsTarget.phone && (
                    <a href={`tel:${directionsTarget.phone}`} className="inline-flex">
                      <Button type="button" size="sm" variant="outline" className="w-full rounded-lg gap-1.5">
                        <Phone className="w-3.5 h-3.5" />
                        Call Hospital
                      </Button>
                    </a>
                  )}
                  {directionsTarget.hospitalRef && (directionsTarget.hospitalRef.availableBeds ?? 0) > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setBookingHospital(directionsTarget.hospitalRef!)}
                      className="rounded-lg gap-1.5"
                    >
                      <BedDouble className="w-3.5 h-3.5" />
                      Book Bed Here
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {bookingHospital && (
        <div className="glass-card p-6 border-red-500/40">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold">Reserve Bed at {bookingHospital.name}</h2>
              <p className="text-xs text-muted-foreground">
                {bookingHospital.availableBeds} / {bookingHospital.totalBeds} beds currently free &bull; Estimated Tariff (Pay at Admission)
              </p>
            </div>
            <button onClick={() => setBookingHospital(null)} className="p-1.5 rounded-lg hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleBookBedSubmit} className="grid md:grid-cols-2 gap-4">
            <input
              required
              placeholder="Patient Name"
              value={bookingForm.patientName}
              onChange={(e) => setBookingForm({ ...bookingForm, patientName: e.target.value })}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />
            <input
              required
              placeholder="Phone Number (+91-...)"
              value={bookingForm.patientPhone}
              onChange={(e) => setBookingForm({ ...bookingForm, patientPhone: e.target.value })}
              className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-muted-foreground mb-2">
                Select Ward Type &amp; Daily Rate
              </label>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {WARD_OPTIONS.map((w) => {
                  const rate = activeHospitalRates[w.value];
                  const selected = bookingForm.wardType === w.value;
                  return (
                    <button
                      key={w.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setBookingForm({ ...bookingForm, wardType: w.value })}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        selected
                          ? "border-red-500/70 bg-red-500/15 ring-1 ring-red-500/40"
                          : "border-white/10 bg-white/5 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{w.shortLabel}</span>
                        <span className="text-xs font-bold tabular-nums text-emerald-400">
                          &#8377;{formatInr(rate)}/day
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">{w.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1">Admission Date</label>
              <input
                type="date"
                required
                value={bookingForm.admissionDate}
                onChange={(e) => setBookingForm({ ...bookingForm, admissionDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-muted-foreground mb-1">Estimated Stay (1–30 Days)</label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={bookingForm.estimatedDays}
                onChange={(e) =>
                  setBookingForm({
                    ...bookingForm,
                    estimatedDays: Math.min(30, Math.max(1, Number(e.target.value) || 1)),
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm tabular-nums"
              />
            </div>

            <input
              placeholder="Medical notes / ward preference"
              value={bookingForm.notes}
              onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
              className="md:col-span-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-sm"
            />

            <div className="md:col-span-2 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-emerald-300">
                  Estimated Tariff (Pay at Admission &bull; No prepayment required)
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                  &#8377;{formatInr(selectedDailyRate)}/day &times; {safeEstimatedDays}{" "}
                  {safeEstimatedDays === 1 ? "day" : "days"}
                </div>
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-foreground tabular-nums">
                  &#8377;{formatInr(estimatedBookingTotal)}
                </span>
                <span className="block text-[11px] text-muted-foreground">Est. Bed Charge</span>
              </div>
            </div>

            <div className="md:col-span-2 flex gap-2">
              <Button
                type="submit"
                disabled={submittingBooking}
                className="rounded-lg gap-2"
              >
                {submittingBooking ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarCheck className="w-4 h-4" />}
                Confirm Bed Booking
              </Button>
              <Button type="button" variant="outline" onClick={() => setBookingHospital(null)} className="rounded-lg">
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      ) : hospitals.length === 0 ? (
        <div className="clinical-surface p-12 text-center">
          <Building2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No Hospitals Found</h3>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {sortedHospitals.map((hospital) => {
            const rates = getHospitalRates(hospital);
            const startingRate = getStartingRate(hospital);
            return (
            <div
              key={hospital.id}
              className="clinical-surface p-6"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg flex-shrink-0 bg-secondary border border-border flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-lg mb-2 truncate">{hospital.name}</h3>
                  <div className="flex items-start gap-2 text-sm text-muted-foreground mb-3">
                    <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span className="line-clamp-2">{hospital.address}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {hospital.rating > 0 && (
                      <div className="flex items-center gap-1 text-xs">
                        <Star className="w-3.5 h-3.5 text-amber-500" fill="currentColor" />
                        <span className="font-medium">{hospital.rating.toFixed(1)}</span>
                      </div>
                    )}
                    {hospital.isEmergencyAvailable && (
                      <span className="px-2 py-0.5 rounded-md bg-secondary border border-border text-primary text-xs font-medium">
                        24/7 ER
                      </span>
                    )}
                    {typeof hospital.distance === "number" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary border border-border text-foreground text-xs font-medium tabular-nums">
                        <MapPin className="w-3 h-3 text-red-600" />
                        {hospital.distance.toFixed(1)} km
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-secondary border border-border text-primary text-xs font-medium tabular-nums">
                      <IndianRupee className="w-3 h-3" />
                      From &#8377;{formatInr(startingRate)}/day
                    </span>
                    {typeof hospital.totalBeds === "number" && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium ${
                          (hospital.availableBeds ?? 0) > 10
                            ? "bg-secondary border-primary/30 text-primary"
                            : (hospital.availableBeds ?? 0) > 0
                            ? "bg-secondary border-amber-600/30 text-amber-700 dark:text-amber-400"
                            : "bg-secondary border-red-600/30 text-red-700 dark:text-red-400"
                        }`}
                      >
                        <BedDouble className="w-3.5 h-3.5" />
                        {hospital.availableBeds ?? 0} / {hospital.totalBeds} Free
                      </span>
                    )}
                  </div>

                  {typeof hospital.totalBeds === "number" && hospital.totalBeds > 0 && (
                    <div className="mb-4 p-3 rounded-lg bg-secondary border border-border space-y-2.5">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-muted-foreground">Bed Capacity</span>
                          <span className="font-medium text-foreground tabular-nums">
                            {hospital.availableBeds ?? 0} available ({hospital.totalBeds} total)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-border overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round(((hospital.availableBeds ?? 0) / hospital.totalBeds) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-border text-center">
                        {WARD_OPTIONS.map((w) => (
                          <div key={w.value} className="rounded-md bg-card border border-border/60 px-1.5 py-1">
                            <div className="text-[10px] text-muted-foreground">{w.shortLabel}</div>
                            <div className="text-[11px] font-semibold text-foreground tabular-nums">
                              &#8377;{formatInr(rates[w.value])}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {/^\d+$/.test(String(hospital.id)) && (
                      <Button
                        size="sm"
                        disabled={(hospital.availableBeds ?? 0) <= 0}
                        onClick={() => setBookingHospital(hospital)}
                        className="flex-1 rounded-lg gap-1.5"
                      >
                        <BedDouble className="w-4 h-4" />
                        Book Bed
                      </Button>
                    )}
                    {hospital.phone && (
                      <a href={`tel:${hospital.phone}`} className="flex-1">
                        <Button size="sm" variant="outline" className="w-full rounded-lg gap-2">
                          <Phone className="w-4 h-4" />
                          Call
                        </Button>
                      </a>
                    )}
                    {hospital.latitude && hospital.longitude && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void openDirectionsPanel({
                            id: hospital.id,
                            name: hospital.name,
                            address: hospital.address,
                            phone: hospital.phone,
                            latitude: hospital.latitude,
                            longitude: hospital.longitude,
                            hospitalRef: hospital,
                          })
                        }
                        className="flex-1 rounded-lg gap-2"
                      >
                        <Navigation className="w-4 h-4" />
                        Directions
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {bookings.length > 0 && (
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold mb-4">Your Hospital Bed Reservations</h2>
          <div className="space-y-3">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="font-semibold">
                    {b.bookingCode} &bull; {b.hospitalName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Patient: {b.patientName} &bull; {b.wardLabel} &bull; Admission: {b.admissionDate}
                  </div>
                  <div className="text-xs text-emerald-300 mt-1 font-medium tabular-nums">
                    &#8377;{formatInr(b.dailyRateInr ?? 1500)}/day &times; {b.estimatedDays ?? 1}{" "}
                    {(b.estimatedDays ?? 1) === 1 ? "day" : "days"} = Est. &#8377;
                    {formatInr(b.totalEstimatedInr ?? b.dailyRateInr ?? 1500)} (Pay at Admission)
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openBookingDirections(b)}
                    className="rounded-lg text-xs gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Directions
                  </Button>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase ${
                      b.status === "cancelled"
                        ? "bg-red-500/20 text-red-400"
                        : "bg-green-500/20 text-green-400"
                    }`}
                  >
                    {b.status}
                  </span>
                  {b.status !== "cancelled" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancelBooking(b.id)}
                      className="rounded-lg text-xs"
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
