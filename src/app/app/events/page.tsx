"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  Compass,
  List,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Navigation,
  Search,
  ThumbsUp,
  Users,
} from "lucide-react";
import { CohortChatPanel } from "@/components/events/cohort-chat-panel";
import { IndiaEventsMap } from "@/components/events/india-events-map";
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
import { Input, Select, Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { MEETUP_CATEGORIES, MEETUP_CITIES } from "@/data/meetups";
import { formatCurrencyINR } from "@/lib/utils";

interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  eventType: string;
  format: string;
  city: string;
  locality: string;
  venueAddress: string;
  latitude: number;
  longitude: number;
  hostName: string;
  skillFocus: string;
  dateLabel: string;
  timeLabel: string;
  capacity: number;
  bookedCount: number;
  seatsRemaining: number;
  isFull: boolean;
  priceInr: number;
  status: string;
  vrNote: string | null;
  distanceKm: number | null;
  userBooking: {
    id: string;
    status: "confirmed" | "waitlisted" | "cancelled";
    waitlistPosition: number | null;
  } | null;
}

interface ChatRoomSummary {
  roomId: string;
  eventId: string;
  title: string;
  eventName: string;
  eventDate: string;
  eventCity: string;
}

interface MeetupProposalItem {
  id: string;
  city: string;
  locality: string;
  category: string;
  title: string;
  description: string;
  preferredDateRange: string;
  threshold: number;
  voteCount: number;
  hasVoted: boolean;
  thresholdReached: boolean;
}

function EventsPageInner() {
  const searchParams = useSearchParams();
  const initialChatParam = searchParams.get("chat");

  const { session, refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [tab, setTab] = React.useState(initialChatParam ? "chats" : "discover");
  const [viewMode, setViewMode] = React.useState<"list" | "map">("list");
  const [selectedMapEventId, setSelectedMapEventId] = React.useState<string | null>(null);

  const [cityFilter, setCityFilter] = React.useState("All");
  const [categoryFilter, setCategoryFilter] = React.useState("All");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [coords, setCoords] = React.useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = React.useState<string | null>(null);

  const [events, setEvents] = React.useState<EventItem[]>([]);
  const [chatRooms, setChatRooms] = React.useState<ChatRoomSummary[]>([]);
  const [activeRoomId, setActiveRoomId] = React.useState<string | null>(initialChatParam);
  const [proposals, setProposals] = React.useState<MeetupProposalItem[]>([]);
  const [busyEventId, setBusyEventId] = React.useState<string | null>(null);

  // Suggest meetup form
  const [propCity, setPropCity] = React.useState("Bengaluru");
  const [propLocality, setPropLocality] = React.useState("");
  const [propCategory, setPropCategory] = React.useState(MEETUP_CATEGORIES[0]);
  const [propTitle, setPropTitle] = React.useState("");
  const [propDesc, setPropDesc] = React.useState("");
  const [propDate, setPropDate] = React.useState("Weekend Morning");

  const fetchDirectory = React.useCallback(async () => {
    const qs = new URLSearchParams();
    if (cityFilter !== "All") qs.set("city", cityFilter);
    if (categoryFilter !== "All") qs.set("category", categoryFilter);
    if (searchQuery.trim()) qs.set("q", searchQuery.trim());
    if (coords) {
      qs.set("lat", String(coords.lat));
      qs.set("lng", String(coords.lng));
    }

    const [evtRes, meetupRes] = await Promise.all([
      fetch(`/api/events?${qs.toString()}`, { cache: "no-store" }),
      fetch("/api/meetups", { cache: "no-store" }),
    ]);

    const evtJson = evtRes.ok ? await evtRes.json() : null;
    const meetupJson = meetupRes.ok ? await meetupRes.json() : null;
    return { evtJson, meetupJson };
  }, [cityFilter, categoryFilter, searchQuery, coords]);

  const loadDirectory = React.useCallback(async () => {
    const { evtJson, meetupJson } = await fetchDirectory();
    if (evtJson) {
      setEvents(evtJson.events ?? []);
      setChatRooms(evtJson.chatRooms ?? []);
      setActiveRoomId((prev) =>
        !prev && evtJson.chatRooms?.length > 0 ? evtJson.chatRooms[0].roomId : prev
      );
    }
    if (meetupJson) {
      setProposals(meetupJson.proposals ?? []);
    }
  }, [fetchDirectory]);

  React.useEffect(() => {
    let active = true;
    fetchDirectory().then(({ evtJson, meetupJson }) => {
      if (!active) return;
      if (evtJson) {
        setEvents(evtJson.events ?? []);
        setChatRooms(evtJson.chatRooms ?? []);
        setActiveRoomId((prev) =>
          !prev && evtJson.chatRooms?.length > 0 ? evtJson.chatRooms[0].roomId : prev
        );
      }
      if (meetupJson) {
        setProposals(meetupJson.proposals ?? []);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchDirectory]);

  function handleRequestLocation() {
    if (!navigator.geolocation) {
      setGeoStatus("Geolocation unavailable in this browser. Use manual city selector.");
      return;
    }
    setGeoStatus("Requesting optional location permission...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGeoStatus("Sorted events nearest to your current coordinates.");
      },
      () => {
        setGeoStatus(
          "Location access declined. Select your city manually using the filter."
        );
      }
    );
  }

  async function handleBook(eventId: string) {
    setBusyEventId(eventId);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "book", eventId }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({
          tone: "info",
          title: res.status === 402 ? "Paid Event Checkout Required" : "Booking failed",
          description: json.error,
        });
        return;
      }

      pushToast({
        tone: "success",
        title:
          json.status === "confirmed"
            ? "Seat Confirmed & Added to Group Chat!"
            : `Added to Waitlist (#${json.waitlistPosition})`,
      });
      await loadDirectory();
      await refreshWorkspace();
      if (json.roomId) {
        setActiveRoomId(json.roomId);
        setTab("chats");
      }
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleCancelBooking(eventId: string) {
    setBusyEventId(eventId);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", eventId }),
      });
      if (res.ok) {
        pushToast({
          tone: "info",
          title: "Booking cancelled & chat access removed",
        });
        await loadDirectory();
        await refreshWorkspace();
      }
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleVoteMeetup(proposalId: string) {
    const res = await fetch("/api/meetups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle-vote", proposalId }),
    });
    if (res.ok) {
      await loadDirectory();
    }
  }

  async function handleProposeMeetup(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/meetups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "propose",
        city: propCity,
        locality: propLocality,
        category: propCategory,
        title: propTitle,
        description: propDesc,
        preferredDateRange: propDate,
        threshold: 25,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Could not submit proposal" });
      return;
    }
    setPropLocality("");
    setPropTitle("");
    setPropDesc("");
    await loadDirectory();
    pushToast({ tone: "success", title: "City meetup proposal submitted!" });
  }

  const eventCategories = Array.from(new Set(events.map((e) => e.category)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="coral">Real-World Events &amp; Cohort Chat</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Discover meetups, book cohorts &amp; connect with your group
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Confirming an event automatically places you into that event&apos;s private participant group chat. Cancelling removes your chat access cleanly.
          </p>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={handleRequestLocation}>
          <Navigation className="h-4 w-4 text-[#1C6E7D]" />
          Use Near Me (Optional)
        </Button>
      </div>

      {geoStatus && (
        <p className="text-xs text-[#145460] bg-[#EAF4F5] border border-[#C6E2E6] rounded-xl px-3 py-2">
          {geoStatus}
        </p>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="discover">Upcoming Events &amp; Cohorts</TabsTrigger>
          <TabsTrigger value="chats">
            My Cohort Group Chats ({chatRooms.length})
          </TabsTrigger>
          <TabsTrigger value="voting">City Demand Voting ({proposals.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="discover" className="space-y-5 mt-5">
          {/* Search + Filters + View Mode */}
          <Card>
            <CardContent className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-4 relative">
                <Search className="h-4 w-4 text-[#69778B] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, topics, localities..."
                  className="pl-9"
                />
              </div>
              <div className="md:col-span-3">
                <Select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}>
                  <option value="All">All Indian Cities</option>
                  {MEETUP_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="md:col-span-3">
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {eventCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="md:col-span-2 flex gap-1 justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "list" ? "primary" : "outline"}
                  onClick={() => setViewMode("list")}
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={viewMode === "map" ? "primary" : "outline"}
                  onClick={() => setViewMode("map")}
                >
                  <MapIcon className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {viewMode === "map" && (
            <IndiaEventsMap
              events={events}
              selectedId={selectedMapEventId}
              onSelect={(id) => setSelectedMapEventId(id)}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((evt) => {
              const isConfirmed = evt.userBooking?.status === "confirmed";
              const isWaitlisted = evt.userBooking?.status === "waitlisted";

              return (
                <Card
                  key={evt.id}
                  className={
                    selectedMapEventId === evt.id
                      ? "border-[#E46036] ring-1 ring-[#E46036]/20"
                      : undefined
                  }
                >
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="teal">{evt.category}</Badge>
                      <Badge variant={evt.isFull ? "warning" : "neutral"}>
                        {evt.seatsRemaining} / {evt.capacity} seats left
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{evt.title}</CardTitle>
                    <CardDescription>{evt.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs text-[#4B5A70]">
                    <div className="space-y-1">
                      <p className="inline-flex items-center gap-1.5 font-medium text-[#122138]">
                        <Calendar className="h-3.5 w-3.5 text-[#1C6E7D]" />
                        {evt.dateLabel} · {evt.timeLabel}
                      </p>
                      <p className="flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#E46036]" />
                        <span>
                          {evt.venueAddress} ({evt.format.replace("_", "-")})
                          {evt.distanceKm !== null && ` · ~${evt.distanceKm} km away`}
                        </span>
                      </p>
                      <p>Host: {evt.hostName}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6E0D4]">
                      <span className="font-mono-num text-base font-bold text-[#122138]">
                        {evt.priceInr === 0 ? "Free" : formatCurrencyINR(evt.priceInr)}
                      </span>

                      <div className="flex flex-wrap gap-2">
                        {isConfirmed ? (
                          <>
                            <Button
                              size="sm"
                              variant="teal"
                              onClick={() => {
                                setActiveRoomId(`room-${evt.id}`);
                                setTab("chats");
                              }}
                            >
                              <MessageSquare className="h-3.5 w-3.5" />
                              Open Group Chat
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyEventId === evt.id}
                              onClick={() => handleCancelBooking(evt.id)}
                            >
                              Cancel Seat
                            </Button>
                          </>
                        ) : isWaitlisted ? (
                          <>
                            <Badge variant="warning">
                              Waitlist #{evt.userBooking?.waitlistPosition}
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyEventId === evt.id}
                              onClick={() => handleCancelBooking(evt.id)}
                            >
                              Leave Waitlist
                            </Button>
                          </>
                        ) : evt.priceInr > 0 ? (
                          <div className="flex items-center gap-2">
                            <Link href={`/checkout?plan=student-premium`}>
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={busyEventId === evt.id}
                                onClick={(e) => {
                                  e.preventDefault();
                                  void handleBook(evt.id);
                                }}
                              >
                                {evt.isFull
                                  ? "Join Waitlist"
                                  : `Book (${formatCurrencyINR(evt.priceInr)})`}
                              </Button>
                            </Link>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={busyEventId === evt.id || !session}
                            onClick={() => handleBook(evt.id)}
                          >
                            {evt.isFull ? "Join Waitlist" : "Confirm Free Seat & Chat"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="chats" className="space-y-4 mt-5">
          {chatRooms.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center space-y-3">
                <Users className="h-8 w-8 text-[#1C6E7D] mx-auto" />
                <h2 className="font-display text-lg font-bold text-[#122138]">
                  No Confirmed Event Group Chats Yet
                </h2>
                <p className="text-sm text-[#4B5A70] max-w-md mx-auto">
                  Confirm your seat in any community meetup or workshop to automatically enter that cohort&apos;s dedicated group chat.
                </p>
                <Button variant="primary" onClick={() => setTab("discover")}>
                  Browse Upcoming Events
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {chatRooms.map((room) => (
                  <Button
                    key={room.roomId}
                    size="sm"
                    variant={activeRoomId === room.roomId ? "teal" : "outline"}
                    onClick={() => setActiveRoomId(room.roomId)}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {room.eventName}
                  </Button>
                ))}
              </div>
              {activeRoomId && <CohortChatPanel roomId={activeRoomId} />}
            </div>
          )}
        </TabsContent>

        <TabsContent value="voting" className="space-y-6 mt-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {proposals.map((prop) => {
              const pct = Math.min(
                100,
                Math.round((prop.voteCount / Math.max(1, prop.threshold)) * 100)
              );
              return (
                <Card key={prop.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="neutral">{prop.city} · {prop.locality}</Badge>
                      <Badge variant={prop.thresholdReached ? "success" : "teal"}>
                        {prop.voteCount} / {prop.threshold} votes
                      </Badge>
                    </div>
                    <CardTitle className="mt-2">{prop.title}</CardTitle>
                    <CardDescription>{prop.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <Progress value={pct} />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#69778B]">{prop.preferredDateRange}</span>
                      <Button
                        size="sm"
                        variant={prop.hasVoted ? "teal" : "primary"}
                        onClick={() => handleVoteMeetup(prop.id)}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        {prop.hasVoted ? "Voted (Remove)" : "Vote Interest"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Suggest a New City Meetup</CardTitle>
              <CardDescription>
                Propose a locality and speaking format so nearby learners can vote demand.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProposeMeetup} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select value={propCity} onChange={(e) => setPropCity(e.target.value)}>
                  {MEETUP_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Input
                  value={propLocality}
                  onChange={(e) => setPropLocality(e.target.value)}
                  placeholder="Locality (e.g., HSR Layout)"
                  required
                />
                <Select
                  value={propCategory}
                  onChange={(e) => setPropCategory(e.target.value as (typeof MEETUP_CATEGORIES)[number])}
                >
                  {MEETUP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <Input
                  value={propDate}
                  onChange={(e) => setPropDate(e.target.value)}
                  placeholder="Preferred timing (e.g., Weekend Morning)"
                  required
                />
                <Input
                  className="sm:col-span-2"
                  value={propTitle}
                  onChange={(e) => setPropTitle(e.target.value)}
                  placeholder="Meetup title"
                  required
                />
                <Textarea
                  className="sm:col-span-2"
                  rows={2}
                  value={propDesc}
                  onChange={(e) => setPropDesc(e.target.value)}
                  placeholder="Describe the speaking practice format..."
                  required
                />
                <div className="sm:col-span-2 flex justify-end">
                  <Button type="submit" variant="primary">
                    <Compass className="h-4 w-4" />
                    Submit Meetup Idea
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function EventsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-6 text-sm text-[#4B5A70]">Loading events directory...</div>
      }
    >
      <EventsPageInner />
    </React.Suspense>
  );
}
