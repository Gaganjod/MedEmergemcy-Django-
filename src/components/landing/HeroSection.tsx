"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  BedDouble,
  Building2,
  MapPin,
  Phone,
  Stethoscope,
} from "lucide-react";
import type { Hospital } from "@/lib/types";

interface PlatformStats {
  hospitals: number;
  totalBeds: number;
  availableBeds: number;
  doctors: number;
  ambulances: number;
  bloodBanks: number;
}

export function HeroSection() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/platform-stats").then((r) => r.json()).catch(() => null),
      fetch("/api/hospitals?limit=4").then((r) => r.json()).catch(() => null),
    ]).then(([statsData, hospData]) => {
      if (!active) return;
      if (statsData?.success && statsData.stats) {
        setStats(statsData.stats);
      }
      if (Array.isArray(hospData?.hospitals)) {
        setHospitals(hospData.hospitals);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeHospital = hospitals[selectedIdx] || null;

  return (
    <section className="border-b border-border bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Editorial Value Proposition & Primary Emergency Action */}
          <div className="lg:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-secondary border border-border text-xs font-medium text-foreground">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              <span>Emergency Dispatch and Hospital Coordination</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight leading-[1.08]">
                Direct emergency dispatch, hospital bed visibility, and patient care in one place.
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
                Submit an emergency request with your GPS location, reserve verified hospital ward beds with transparent daily tariffs, check regional blood availability, and access medical records from a single account.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/emergency">
                <Button
                  size="lg"
                  className="w-full sm:w-auto h-12 px-6 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold emergency-pulse gap-2"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Request Emergency SOS
                </Button>
              </Link>
              <Link href="/dashboard/hospitals">
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full sm:w-auto h-12 px-6 rounded-lg font-medium"
                >
                  Find Hospital Beds
                </Button>
              </Link>
              <a href="tel:108">
                <Button
                  size="lg"
                  variant="ghost"
                  className="w-full sm:w-auto h-12 px-5 rounded-lg font-medium text-red-700 dark:text-red-400 gap-2"
                >
                  <Phone className="w-4 h-4" />
                  Call 108
                </Button>
              </a>
            </div>

            {/* Verified Live Database Metrics (zero invented statistics) */}
            <div className="pt-6 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {stats ? stats.hospitals : "--"}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Connected hospitals
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {stats ? stats.availableBeds : "--"}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Open ward beds listed
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {stats ? stats.ambulances : "--"}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Registered fleet units
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums">
                  {stats ? stats.bloodBanks : "--"}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Regional blood centers
                </div>
              </div>
            </div>
          </div>

          {/* Real Database-Backed Regional Hospital Directory Panel */}
          <div className="lg:col-span-5">
            <div className="clinical-surface p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-border">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-primary font-medium">
                    Regional Network Directory
                  </p>
                  <h2 className="text-base font-bold mt-0.5">
                    Partner Hospitals &amp; Bed Capacity
                  </h2>
                </div>
                <Link
                  href="/dashboard/hospitals"
                  className="text-xs font-semibold text-primary hover:underline shrink-0"
                >
                  View all
                </Link>
              </div>

              {hospitals.length > 0 ? (
                <>
                  <div className="space-y-2">
                    {hospitals.map((hospital, idx) => {
                      const active = idx === selectedIdx;
                      return (
                        <button
                          key={hospital.id}
                          type="button"
                          onClick={() => setSelectedIdx(idx)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? "bg-secondary border-primary/50"
                              : "bg-background border-border hover:bg-secondary/60"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold truncate">
                              {hospital.name}
                            </span>
                            <span className="font-mono text-xs font-medium text-primary shrink-0">
                              {hospital.availableBeds} / {hospital.totalBeds} free
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1 truncate">
                            {hospital.address}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {activeHospital && (
                    <div className="pt-4 border-t border-border space-y-3">
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-lg bg-secondary border border-border">
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                            <BedDouble className="w-3.5 h-3.5 text-primary" />
                            <span>Starting Ward Rate</span>
                          </div>
                          <div className="font-mono text-sm font-bold">
                            ₹{activeHospital.startingBedPriceInr ?? 1500}/day
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-secondary border border-border">
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                            <Building2 className="w-3.5 h-3.5 text-primary" />
                            <span>Emergency Phone</span>
                          </div>
                          <div className="font-mono text-xs font-semibold truncate">
                            {activeHospital.phone}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{activeHospital.address}</span>
                        </span>
                        <Link href="/dashboard/hospitals" className="shrink-0">
                          <Button size="sm" variant="outline" className="h-8 text-xs rounded-md">
                            Reserve Bed
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <Stethoscope className="w-6 h-6 text-muted-foreground mx-auto" />
                  <p className="text-sm font-medium">Loading connected hospital directory</p>
                  <p className="text-xs text-muted-foreground">
                    Emergency requests remain available immediately via Request Emergency SOS.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
