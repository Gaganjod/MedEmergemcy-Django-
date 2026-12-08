"use client";

import { useEffect, useRef } from "react";
import type * as LeafletNS from "leaflet";

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
  tone?: "hospital" | "patient" | "ambulance" | "blood";
}

interface ClinicalMapProps {
  center: [number, number];
  zoom?: number;
  markers?: MapMarker[];
  routeCoordinates?: Array<[number, number]>;
  heightClass?: string;
  onMarkerSelect?: (id: string) => void;
}

const MARKER_COLORS: Record<NonNullable<MapMarker["tone"]>, string> = {
  hospital: "#0f766e",
  patient: "#dc2626",
  ambulance: "#b45309",
  blood: "#be123c",
};

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function ClinicalMap({
  center,
  zoom = 13,
  markers = [],
  routeCoordinates = [],
  heightClass = "h-72",
  onMarkerSelect,
}: ClinicalMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const layerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const onSelectRef = useRef(onMarkerSelect);

  useEffect(() => {
    onSelectRef.current = onMarkerSelect;
  }, [onMarkerSelect]);

  useEffect(() => {
    let active = true;
    const el = containerRef.current;
    if (!el) return;

    const initAndRender = async () => {
      const L = await import("leaflet");
      if (!active || !containerRef.current) return;

      if (!mapRef.current) {
        const map = L.map(containerRef.current, {
          center,
          zoom,
          zoomControl: true,
          scrollWheelZoom: false,
        });

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap contributors",
          maxZoom: 19,
        }).addTo(map);

        mapRef.current = map;
        layerGroupRef.current = L.layerGroup().addTo(map);
      }

      const map = mapRef.current;
      const layer = layerGroupRef.current;
      if (!map || !layer) return;

      layer.clearLayers();
      const boundsPoints: Array<[number, number]> = [];

      if (routeCoordinates.length >= 2) {
        const polyline = L.polyline(routeCoordinates, {
          color: "#0f766e",
          weight: 4,
          opacity: 0.9,
        }).addTo(layer);
        polyline.getLatLngs().forEach((pt) => {
          if ("lat" in pt && "lng" in pt) {
            boundsPoints.push([pt.lat, pt.lng]);
          }
        });
      }

      markers.forEach((m) => {
        if (!Number.isFinite(m.lat) || !Number.isFinite(m.lng)) return;
        const fill = MARKER_COLORS[m.tone || "hospital"];
        const icon = L.divIcon({
          className: "clinical-map-pin",
          html: `<span style="display:flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:9999px;background:${fill};border:2.5px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        });

        const popupHtml = `
          <div style="font-family:inherit;min-width:150px;">
            <div style="font-weight:600;font-size:13px;color:#14171a;">${escapeHtml(m.title)}</div>
            ${m.subtitle ? `<div style="font-size:11px;color:#57534e;margin-top:2px;">${escapeHtml(m.subtitle)}</div>` : ""}
          </div>
        `;

        const marker = L.marker([m.lat, m.lng], { icon })
          .bindPopup(popupHtml)
          .addTo(layer);
        marker.on("click", () => {
          onSelectRef.current?.(m.id);
        });
        boundsPoints.push([m.lat, m.lng]);
      });

      if (boundsPoints.length >= 2) {
        map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 15 });
      } else if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], zoom);
      } else {
        map.setView(center, zoom);
      }
    };

    void initAndRender();

    return () => {
      active = false;
    };
  }, [center, zoom, markers, routeCoordinates]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-border overflow-hidden bg-secondary`}
      aria-label="Interactive regional healthcare map"
    />
  );
}
