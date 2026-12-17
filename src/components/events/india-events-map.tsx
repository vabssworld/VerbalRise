"use client";

import * as React from "react";
import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export interface MapEventPoint {
  id: string;
  title: string;
  city: string;
  locality: string;
  venueAddress: string;
  latitude: number;
  longitude: number;
  seatsRemaining: number;
  priceInr: number;
  dateLabel: string;
  distanceKm: number | null;
}

/**
 * Interactive SVG geospatial map over India bounds (lat 8°N..33°N, lng 68°E..90°E)
 * ensuring offline/API-key-free reliability with direct external map links.
 */
export function IndiaEventsMap({
  events,
  selectedId,
  onSelect,
}: {
  events: MapEventPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  // Bounds spanning Indian metropolitan cities cleanly
  const minLat = 11.5;
  const maxLat = 30.0;
  const minLng = 71.5;
  const maxLng = 82.0;

  function project(lat: number, lng: number) {
    const xPct = Math.min(92, Math.max(8, ((lng - minLng) / (maxLng - minLng)) * 84 + 8));
    const yPct = Math.min(90, Math.max(10, (1 - (lat - minLat) / (maxLat - minLat)) * 80 + 10));
    return { xPct, yPct };
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 relative h-[360px] bg-[#EAF4F5] border-b lg:border-b-0 lg:border-r border-[#E6E0D4] overflow-hidden">
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#1C6E7D_1px,transparent_1px)] [background-size:22px_22px]" />
          <div className="absolute top-3 left-3 z-10 rounded-lg bg-white/90 px-3 py-1.5 text-[11px] font-medium text-[#122138] border border-[#E6E0D4]">
            Interactive India Event Coordinates View (Click any city pin)
          </div>

          {events.map((evt) => {
            const { xPct, yPct } = project(evt.latitude, evt.longitude);
            const active = selectedId === evt.id;
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => onSelect(evt.id)}
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm transition-transform cursor-pointer flex items-center gap-1 ${
                  active
                    ? "bg-[#E46036] text-white scale-110 z-20 ring-4 ring-[#E46036]/25"
                    : "bg-white text-[#122138] border border-[#1C6E7D] hover:scale-105 z-10"
                }`}
              >
                <MapPin className="h-3 w-3 shrink-0" />
                <span>{evt.city}</span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-4 p-4 space-y-3 bg-white max-h-[360px] overflow-y-auto">
          <p className="text-xs font-semibold text-[#122138]">
            Pinned Locations ({events.length})
          </p>
          {events.map((evt) => (
            <button
              key={evt.id}
              type="button"
              onClick={() => onSelect(evt.id)}
              className={`w-full text-left rounded-xl border p-3 text-xs transition-colors cursor-pointer space-y-1 ${
                selectedId === evt.id
                  ? "border-[#E46036] bg-[#FDF5E9]"
                  : "border-[#E6E0D4] hover:bg-[#FAF8F4]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#122138]">{evt.title}</span>
                <Badge variant={evt.seatsRemaining > 0 ? "teal" : "warning"}>
                  {evt.seatsRemaining > 0 ? `${evt.seatsRemaining} left` : "Full"}
                </Badge>
              </div>
              <p className="text-[#4B5A70]">
                {evt.locality}, {evt.city} · {evt.dateLabel}
              </p>
              {evt.distanceKm !== null && (
                <p className="text-[11px] font-mono-num text-[#1C6E7D]">
                  ~{evt.distanceKm} km from your location
                </p>
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
