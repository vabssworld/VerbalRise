"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Glasses,
  Info,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import { VrPilotConceptArt } from "@/components/illustrations/editorial-art";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WORKSHOPS_CATALOG } from "@/data/workshops";
import { getAvailableSeats } from "@/lib/services/data-service";
import { cn, formatCurrencyINR, formatShortDate } from "@/lib/utils";
import { WorkshopItem } from "@/types/verbalrise";

function WorkshopsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") === "activities" ? "activities" : "catalog";
  const { activeWorkspace, bookWorkshop, cancelBooking } = useApp();

  const [bookingWorkshop, setBookingWorkshop] = React.useState<WorkshopItem | null>(
    null
  );
  const [selectedSessionId, setSelectedSessionId] = React.useState<string>("");
  const [bookingStep, setBookingStep] = React.useState<1 | 2 | 3>(1);
  const [bookingError, setBookingError] = React.useState<string | null>(null);

  if (!activeWorkspace) return null;

  const activeBookings = activeWorkspace.workshopBookings.filter(
    (b) => b.status === "confirmed-demo"
  );

  function setTab(nextTab: string) {
    router.push(nextTab === "activities" ? "/app/workshops?tab=activities" : "/app/workshops");
  }

  function isSessionBooked(workshopId: string, sessionId: string) {
    return activeBookings.some(
      (b) => b.workshopId === workshopId && b.sessionId === sessionId
    );
  }

  function openBookingFlow(workshop: WorkshopItem) {
    setBookingWorkshop(workshop);
    const firstOpenSession =
      workshop.sessions.find(
        (s) =>
          !isSessionBooked(workshop.id, s.id) &&
          getAvailableSeats(activeWorkspace, workshop.id, s.id) > 0
      ) ?? workshop.sessions[0];
    setSelectedSessionId(firstOpenSession.id);
    setBookingStep(1);
    setBookingError(null);
  }

  function handleConfirmBooking() {
    if (!bookingWorkshop || !selectedSessionId) return;
    const res = bookWorkshop(bookingWorkshop.id, selectedSessionId);
    if (!res.ok) {
      setBookingError(res.error ?? "Could not complete demo booking.");
      return;
    }
    setBookingError(null);
    setBookingStep(3);
  }

  const chosenSession = bookingWorkshop?.sessions.find(
    (s) => s.id === selectedSessionId
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="teal">Facilitated Workshops & Bookings</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Guided workshops with live peer feedback
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Small-cohort workshops designed to stretch your comfort zone alongside a facilitator. Bookings here run in clearly marked simulated checkout mode.
          </p>
        </div>

        <Badge variant="warning" className="self-start md:self-auto">
          Simulated Demo Checkout • No Payment Processed
        </Badge>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="catalog">
            Workshop Catalog ({WORKSHOPS_CATALOG.length})
          </TabsTrigger>
          <TabsTrigger value="activities">
            My Activities ({activeBookings.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {WORKSHOPS_CATALOG.map((ws) => {
              const totalRemaining = ws.sessions.reduce(
                (acc, s) => acc + getAvailableSeats(activeWorkspace, ws.id, s.id),
                0
              );
              const bookedCount = ws.sessions.filter((s) =>
                isSessionBooked(ws.id, s.id)
              ).length;
              const allBookableReserved = ws.sessions.every(
                (s) =>
                  isSessionBooked(ws.id, s.id) ||
                  getAvailableSeats(activeWorkspace, ws.id, s.id) <= 0
              );

              return (
                <Card key={ws.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="teal">{ws.skillFocus}</Badge>
                        <Badge variant="neutral">{ws.format}</Badge>
                        {bookedCount > 0 ? (
                          <Badge variant="success">Reserved (Demo)</Badge>
                        ) : null}
                      </div>
                      <span className="font-mono-num text-sm font-bold text-[#122138]">
                        {formatCurrencyINR(ws.priceINR)} (Demo)
                      </span>
                    </div>
                    <CardTitle className="mt-3">{ws.title}</CardTitle>
                    <CardDescription>{ws.description}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 text-xs space-y-1.5">
                      <p className="flex items-center gap-2 text-[#122138]">
                        <Users className="h-3.5 w-3.5 text-[#1C6E7D]" />
                        <span>{ws.facilitatorLabel}</span>
                      </p>
                      <p className="flex items-center gap-2 text-[#4B5A70]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {ws.durationLabel} • {ws.city}
                        </span>
                      </p>
                      <p className="flex items-center gap-2 text-[#4B5A70]">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span>
                          {ws.sessions.length} upcoming demo{" "}
                          {ws.sessions.length === 1 ? "slot" : "slots"} ({totalRemaining}{" "}
                          seats left total)
                        </span>
                      </p>
                      {ws.vrEnabledPilotNote ? (
                        <p className="flex items-center gap-2 text-[#B8431D] pt-0.5">
                          <Glasses className="h-3.5 w-3.5 shrink-0" />
                          <span>{ws.vrEnabledPilotNote}</span>
                        </p>
                      ) : null}
                    </div>

                    {allBookableReserved && bookedCount > 0 ? (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setTab("activities")}
                      >
                        Manage Booking in My Activities
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        className="w-full"
                        onClick={() => openBookingFlow(ws)}
                      >
                        View Sessions & Book (Demo)
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Honest Planned VR Experience Section */}
          <Card className="border-[#D3CAB9] bg-white">
            <CardContent className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EFE7] border border-[#E6E0D4] px-3 py-1 text-xs font-semibold text-[#122138]">
                  <Glasses className="h-3.5 w-3.5 text-[#E46036]" />
                  <span>Planned / Partner-Enabled Pilot Feature</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#122138]">
                  Experience real situations through immersive VR.
                </h2>
                <p className="text-sm text-[#4B5A70] leading-relaxed">
                  For learners preparing for high-stakes stage talks or tough panels, VerbalRise is exploring optional immersive room simulations delivered only in controlled environments — never requiring personal VR hardware at home.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 space-y-1">
                    <Sparkles className="h-4 w-4 text-[#E46036]" />
                    <p className="font-semibold text-[#122138]">In booked workshops</p>
                    <p className="text-[#4B5A70]">Optional guided rehearsal station during select in-person studios.</p>
                  </div>
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 space-y-1">
                    <Building2 className="h-4 w-4 text-[#1C6E7D]" />
                    <p className="font-semibold text-[#122138]">At partner colleges</p>
                    <p className="text-[#4B5A70]">Shared campus placement-cell rooms for stage & viva anxiety practice.</p>
                  </div>
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 space-y-1">
                    <MapPin className="h-4 w-4 text-[#267355]" />
                    <p className="font-semibold text-[#122138]">Controlled campus labs</p>
                    <p className="text-[#4B5A70]">Facilitator-supported pilot sessions (not currently live in browser).</p>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5">
                <VrPilotConceptArt />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activities" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                My Activities — Workshop Reservations
              </CardTitle>
              <CardDescription>
                All workshop bookings confirmed in simulated demo mode appear here and persist locally across refreshes.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {activeWorkspace.workshopBookings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#D3CAB9] bg-[#FAF8F4] p-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#122138]">
                    No workshop reservations yet
                  </p>
                  <p className="text-xs text-[#4B5A70]">
                    Switch to Workshop Catalog to reserve a demo seat.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTab("catalog")}
                  >
                    Browse Workshops
                  </Button>
                </div>
              ) : (
                activeWorkspace.workshopBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className={cn(
                      "rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
                      booking.status === "confirmed-demo"
                        ? "border-[#C4E3D4] bg-[#ECF6F1]/70"
                        : "border-[#E6E0D4] bg-[#FAF8F4] opacity-75"
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#122138]">
                          {booking.workshopTitle}
                        </p>
                        <Badge
                          variant={
                            booking.status === "confirmed-demo" ? "success" : "neutral"
                          }
                        >
                          {booking.status === "confirmed-demo"
                            ? "Confirmed (Simulated Demo)"
                            : "Cancelled"}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#4B5A70]">
                        {booking.sessionLabel} • {booking.venueOrLink}
                      </p>
                      <p className="text-[11px] text-[#69778B]">
                        Booked {formatShortDate(booking.bookedAt)} • Demo Fee:{" "}
                        {formatCurrencyINR(booking.priceINR)} (not charged)
                      </p>
                    </div>
                    {booking.status === "confirmed-demo" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => cancelBooking(booking.id)}
                      >
                        Cancel Demo Seat
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Multi-Step Booking Modal */}
      <Dialog
        open={Boolean(bookingWorkshop)}
        onOpenChange={(open) => {
          if (!open) setBookingWorkshop(null);
        }}
      >
        <DialogContent>
          {bookingWorkshop ? (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="warning">Simulated Checkout</Badge>
                  <span className="font-mono-num text-xs text-[#69778B]">
                    Step {bookingStep} of 3
                  </span>
                </div>
                <DialogTitle className="mt-1">{bookingWorkshop.title}</DialogTitle>
                <DialogDescription>{bookingWorkshop.description}</DialogDescription>
              </DialogHeader>

              {bookingStep === 1 && (
                <div className="space-y-4">
                  <p className="text-xs font-semibold text-[#122138]">
                    Select an upcoming demo session:
                  </p>
                  <div className="space-y-2.5">
                    {bookingWorkshop.sessions.map((session) => {
                      const remaining = getAvailableSeats(
                        activeWorkspace,
                        bookingWorkshop.id,
                        session.id
                      );
                      const alreadyBooked = isSessionBooked(
                        bookingWorkshop.id,
                        session.id
                      );
                      const isFull = remaining <= 0;
                      const unavailable = isFull || alreadyBooked;
                      const selected = selectedSessionId === session.id;
                      return (
                        <button
                          key={session.id}
                          type="button"
                          disabled={unavailable}
                          onClick={() => setSelectedSessionId(session.id)}
                          className={cn(
                            "w-full rounded-xl border p-3.5 text-left transition-colors",
                            unavailable
                              ? "border-[#E6E0D4] bg-[#F3EFE7] opacity-70 cursor-not-allowed"
                              : selected
                              ? "border-[#1C6E7D] bg-[#EAF4F5] cursor-pointer"
                              : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4] cursor-pointer"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#122138]">
                              {session.dateLabel} • {session.timeLabel}
                            </span>
                            <Badge variant={alreadyBooked ? "success" : isFull ? "neutral" : "teal"}>
                              {alreadyBooked
                                ? "Already Reserved"
                                : isFull
                                ? "Full (0 left)"
                                : `${remaining} seats left`}
                            </Badge>
                          </div>
                          <p className="text-xs text-[#4B5A70] mt-1">
                            {session.venueOrLink}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      variant="outline"
                      onClick={() => setBookingWorkshop(null)}
                    >
                      Close
                    </Button>
                    <Button
                      variant="primary"
                      disabled={
                        !chosenSession ||
                        isSessionBooked(bookingWorkshop.id, chosenSession.id) ||
                        getAvailableSeats(
                          activeWorkspace,
                          bookingWorkshop.id,
                          chosenSession.id
                        ) <= 0
                      }
                      onClick={() => setBookingStep(2)}
                    >
                      Review Booking
                    </Button>
                  </div>
                </div>
              )}

              {bookingStep === 2 && chosenSession && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2 text-xs">
                    <p className="font-semibold text-[#122138] text-sm">
                      Confirm Simulated Reservation
                    </p>
                    <p className="text-[#4B5A70]">
                      <strong>Attendee:</strong> {activeWorkspace.profile.name}
                    </p>
                    <p className="text-[#4B5A70]">
                      <strong>Session:</strong> {chosenSession.dateLabel} •{" "}
                      {chosenSession.timeLabel}
                    </p>
                    <p className="text-[#4B5A70]">
                      <strong>Venue / Format:</strong> {chosenSession.venueOrLink} (
                      {bookingWorkshop.format})
                    </p>
                    <p className="text-[#122138] font-semibold">
                      Demo Pass Price: {formatCurrencyINR(bookingWorkshop.priceINR)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-3 text-xs text-[#9A5810] flex items-start gap-2">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Simulated checkout notice: clicking Confirm saves a demo reservation locally. No actual payment is charged.
                    </span>
                  </div>

                  {bookingError ? (
                    <p role="alert" className="text-xs font-medium text-[#C23B3B]">
                      {bookingError}
                    </p>
                  ) : null}

                  <div className="flex justify-between gap-2">
                    <Button variant="outline" onClick={() => setBookingStep(1)}>
                      Back
                    </Button>
                    <Button variant="primary" onClick={handleConfirmBooking}>
                      Confirm Demo Booking
                    </Button>
                  </div>
                </div>
              )}

              {bookingStep === 3 && chosenSession && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#C4E3D4] bg-[#ECF6F1] p-4 space-y-2">
                    <div className="flex items-center gap-2 text-[#1E5C44] font-semibold text-sm">
                      <CheckCircle2 className="h-5 w-5" />
                      <span>Demo Seat Reserved</span>
                    </div>
                    <p className="text-xs text-[#1E5C44]">
                      Your simulated booking for{" "}
                      <strong>{bookingWorkshop.title}</strong> ({chosenSession.dateLabel}) has been added to My Activities.
                    </p>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setBookingWorkshop(null)}
                    >
                      Done
                    </Button>
                    <Button
                      variant="teal"
                      onClick={() => {
                        setBookingWorkshop(null);
                        setTab("activities");
                      }}
                    >
                      View My Activities
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function WorkshopsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-10 text-sm text-[#4B5A70]">Loading workshops...</div>
      }
    >
      <WorkshopsContent />
    </React.Suspense>
  );
}
