"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Glasses,
  MapPin,
  MessageSquare,
  Users,
} from "lucide-react";
import { VrPilotConceptArt } from "@/components/illustrations/editorial-art";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { WORKSHOPS_CATALOG } from "@/data/workshops";
import { formatCurrencyINR, formatShortDate } from "@/lib/utils";

interface LiveWorkshopEvent {
  id: string;
  title: string;
  description: string;
  category: string;
  eventType: string;
  format: string;
  city: string;
  locality: string;
  venueAddress: string;
  hostName: string;
  skillFocus: string;
  dateLabel: string;
  timeLabel: string;
  capacity: number;
  bookedCount: number;
  seatsRemaining: number;
  isFull: boolean;
  priceInr: number;
  vrNote: string | null;
  userBooking: {
    id: string;
    status: "confirmed" | "waitlisted" | "cancelled";
    waitlistPosition: number | null;
  } | null;
}

function WorkshopsPageInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "activities" ? "activities" : "catalog";
  const { activeWorkspace, refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [tab, setTab] = React.useState(initialTab);
  const [liveEvents, setLiveEvents] = React.useState<LiveWorkshopEvent[]>([]);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadWorkshops = React.useCallback(async () => {
    const res = await fetch("/api/events", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setLiveEvents(json.events ?? []);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/events", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setLiveEvents(json.events ?? []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleBook(eventId: string) {
    setBusyId(eventId);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "book", eventId }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({
          tone: res.status === 402 ? "info" : "error",
          title: res.status === 402 ? "Payment Required" : "Booking failed",
          description: json.error,
        });
        return;
      }
      pushToast({
        tone: "success",
        title:
          json.status === "confirmed"
            ? "Seat Confirmed & Added to Group Chat"
            : `Joined Waitlist (#${json.waitlistPosition})`,
      });
      await loadWorkshops();
      await refreshWorkspace();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(eventId: string) {
    setBusyId(eventId);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", eventId }),
      });
      if (res.ok) {
        pushToast({ tone: "info", title: "Booking cancelled" });
        await loadWorkshops();
        await refreshWorkspace();
      }
    } finally {
      setBusyId(null);
    }
  }

  const myBookings = activeWorkspace?.workshopBookings ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="teal">Workshops, Cohorts &amp; Guided Labs</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Small-cohort workshops for practical speaking mastery
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Book live sessions with transparent seat capacities. Confirming places you automatically into the event&apos;s cohort group chat.
          </p>
        </div>
        <Link href="/app/events?tab=chats">
          <Button variant="outline" size="sm">
            <MessageSquare className="h-4 w-4 text-[#1C6E7D]" />
            Open Cohort Group Chats
          </Button>
        </Link>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="catalog">Live &amp; Scheduled Sessions ({liveEvents.length})</TabsTrigger>
          <TabsTrigger value="curriculum">Core Workshop Modules ({WORKSHOPS_CATALOG.length})</TabsTrigger>
          <TabsTrigger value="activities">My Bookings ({myBookings.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-6 mt-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveEvents.map((evt) => {
              const isConfirmed = evt.userBooking?.status === "confirmed";
              const isWaitlisted = evt.userBooking?.status === "waitlisted";

              return (
                <Card key={evt.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="teal">{evt.skillFocus}</Badge>
                      <Badge variant={evt.isFull ? "warning" : "neutral"}>
                        {evt.seatsRemaining} / {evt.capacity} seats left
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{evt.title}</CardTitle>
                    <CardDescription>{evt.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs text-[#4B5A70]">
                    <p className="inline-flex items-center gap-1.5 font-medium text-[#122138]">
                      <CalendarDays className="h-3.5 w-3.5 text-[#1C6E7D]" />
                      {evt.dateLabel} · {evt.timeLabel}
                    </p>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#E46036]" />
                      <span>{evt.venueAddress}</span>
                    </p>
                    {evt.vrNote && (
                      <p className="flex items-center gap-1.5 text-[#B8431D]">
                        <Glasses className="h-3.5 w-3.5 shrink-0" />
                        <span>{evt.vrNote}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E6E0D4]">
                      <span className="font-mono-num text-base font-bold text-[#122138]">
                        {evt.priceInr === 0 ? "Free" : formatCurrencyINR(evt.priceInr)}
                      </span>
                      <div className="flex gap-2">
                        {isConfirmed ? (
                          <>
                            <Link href={`/app/events?chat=room-${evt.id}`}>
                              <Button size="sm" variant="teal">
                                <MessageSquare className="h-3.5 w-3.5" />
                                Cohort Chat
                              </Button>
                            </Link>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === evt.id}
                              onClick={() => handleCancel(evt.id)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : isWaitlisted ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === evt.id}
                            onClick={() => handleCancel(evt.id)}
                          >
                            Leave Waitlist (#{evt.userBooking?.waitlistPosition})
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busyId === evt.id}
                            onClick={() => handleBook(evt.id)}
                          >
                            {evt.isFull ? "Join Waitlist" : "Book Seat"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Preserved Honest Planned VR Experience Section */}
          <Card className="border-[#D3CAB9] bg-white">
            <CardContent className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3">
                <Badge variant="coral">Planned &amp; Partner-Enabled Experience</Badge>
                <h2 className="font-display text-2xl font-bold text-[#122138]">
                  Experience real situations through immersive VR.
                </h2>
                <p className="text-sm text-[#4B5A70] leading-relaxed">
                  For learners preparing for high-stakes stage talks or tough panels, VerbalRise is exploring optional immersive room simulations delivered only in controlled environments — never requiring personal VR hardware at home.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
                    <p className="font-semibold text-[#122138]">In booked workshops</p>
                    <p className="text-[#4B5A70] mt-1">
                      Guided headset warm-ups led safely by facilitators.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
                    <p className="font-semibold text-[#122138]">At partner colleges</p>
                    <p className="text-[#4B5A70] mt-1">
                      Planned deployment inside college communication &amp; placement labs.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
                    <p className="font-semibold text-[#122138]">Controlled campus rooms</p>
                    <p className="text-[#4B5A70] mt-1">
                      Gradual exposure from supportive 6-person rooms to large halls.
                    </p>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5">
                <VrPilotConceptArt />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preserve all 6 original VerbalRise workshop curricula */}
        <TabsContent value="curriculum" className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {WORKSHOPS_CATALOG.map((ws) => (
            <Card key={ws.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="teal">{ws.skillFocus}</Badge>
                  <Badge variant="neutral">{ws.durationLabel}</Badge>
                </div>
                <CardTitle className="mt-2">{ws.title}</CardTitle>
                <CardDescription>{ws.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-[#4B5A70]">
                <p>
                  <Users className="h-3.5 w-3.5 inline mr-1.5 text-[#1C6E7D]" />
                  {ws.format} · {ws.city}
                </p>
                {ws.vrEnabledPilotNote && (
                  <p className="text-[#B8431D]">
                    <Glasses className="h-3.5 w-3.5 inline mr-1.5" />
                    {ws.vrEnabledPilotNote}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="activities" className="space-y-4 mt-5">
          {myBookings.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-[#4B5A70]">
                You haven&apos;t booked an upcoming event or workshop yet.
              </CardContent>
            </Card>
          ) : (
            myBookings.map((booking) => (
              <Card key={booking.id}>
                <CardContent className="p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#267355]" />
                      <p className="font-semibold text-[#122138]">
                        {booking.workshopTitle}
                      </p>
                    </div>
                    <p className="text-xs text-[#4B5A70] mt-1">
                      {booking.sessionLabel} · {booking.venueOrLink} · Booked{" "}
                      {formatShortDate(booking.bookedAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/app/events?chat=room-${booking.workshopId}`}>
                      <Button size="sm" variant="teal">
                        <MessageSquare className="h-3.5 w-3.5" />
                        Open Group Chat
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === booking.workshopId}
                      onClick={() => handleCancel(booking.workshopId)}
                    >
                      Cancel Seat
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function WorkshopsPage() {
  return (
    <React.Suspense fallback={<div className="p-6 text-sm text-[#4B5A70]">Loading workshops...</div>}>
      <WorkshopsPageInner />
    </React.Suspense>
  );
}
