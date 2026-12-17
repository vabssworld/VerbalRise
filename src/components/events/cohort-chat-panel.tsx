"use client";

import * as React from "react";
import {
  Ban,
  Calendar,
  ExternalLink,
  Flag,
  MapPin,
  Megaphone,
  Send,
  Shield,
  Users,
} from "lucide-react";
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
import { Input, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn, formatShortDate } from "@/lib/utils";

export interface ChatParticipantItem {
  userId: string;
  role: "participant" | "organizer";
  displayName: string;
  city: string;
}

export interface ChatMessageItem {
  id: string;
  senderId: string;
  senderDisplayName: string;
  messageType: "text" | "announcement" | "system";
  body: string;
  createdAt: string;
}

export interface ChatRoomState {
  room: {
    roomId: string;
    eventId: string;
    title: string;
    eventName: string;
    eventDate: string;
    eventTime: string;
    eventCity: string;
    eventVenue: string;
    eventStatus: string;
    announcement: string | null;
  };
  participants: ChatParticipantItem[];
  messages: ChatMessageItem[];
}

export function CohortChatPanel({ roomId }: { roomId: string }) {
  const { session } = useApp();
  const { pushToast } = useToast();

  const [state, setState] = React.useState<ChatRoomState | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [messageText, setMessageText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [reportTargetId, setReportTargetId] = React.useState<string | null>(null);
  const [reportReason, setReportReason] = React.useState("");
  const endRef = React.useRef<HTMLDivElement | null>(null);

  const fetchSnapshot = React.useCallback(async () => {
    const res = await fetch(`/api/events/${encodeURIComponent(roomId)}/chat`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Unable to open cohort chat.");
      setState(null);
      return;
    }
    setError(null);
    setState(json);
  }, [roomId]);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/events/${encodeURIComponent(roomId)}/chat`, {
      cache: "no-store",
    })
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok) {
          setError(json.error || "Unable to open cohort chat.");
          setState(null);
        } else {
          setError(null);
          setState(json);
        }
      });

    // Realtime Server-Sent Events subscription
    const source = new EventSource(
      `/api/events/${encodeURIComponent(roomId)}/chat/stream`
    );

    source.addEventListener("init", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as ChatRoomState;
        setState(data);
        setError(null);
      } catch {
        // Ignore parse error
      }
    });

    source.addEventListener("messages", (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent).data) as {
          messages: ChatMessageItem[];
          participants: ChatParticipantItem[];
        };
        setState((prev) => {
          if (!prev) return prev;
          const existingIds = new Set(prev.messages.map((m) => m.id));
          const fresh = payload.messages.filter((m) => !existingIds.has(m.id));
          if (fresh.length === 0) return prev;
          return {
            ...prev,
            participants: payload.participants ?? prev.participants,
            messages: [...prev.messages, ...fresh],
          };
        });
      } catch {
        // Ignore parse error
      }
    });

    return () => {
      active = false;
      source.close();
    };
  }, [roomId]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state?.messages.length]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(roomId)}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "message",
          body: messageText.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Message not sent",
          description: json.error,
        });
        return;
      }
      setMessageText("");
      setState((prev) =>
        prev
          ? {
              ...prev,
              messages: prev.messages.some((m) => m.id === json.message.id)
                ? prev.messages
                : [...prev.messages, json.message],
            }
          : prev
      );
    } finally {
      setSending(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTargetId) return;
    const res = await fetch(`/api/events/${encodeURIComponent(roomId)}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "report",
        messageId: reportTargetId,
        reason: reportReason,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Could not report" });
      return;
    }
    setReportTargetId(null);
    setReportReason("");
    pushToast({ tone: "success", title: "Message reported to moderators" });
  }

  async function handleBlockUser(targetUserId: string, name: string) {
    const res = await fetch(`/api/events/${encodeURIComponent(roomId)}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "block",
        targetUserId,
      }),
    });
    if (res.ok) {
      await fetchSnapshot();
      pushToast({
        tone: "info",
        title: `Blocked ${name}`,
        description: "Their messages are hidden from your cohort chat view.",
      });
    }
  }

  if (error) {
    return (
      <Card className="border-[#F3B7B2]">
        <CardContent className="p-6 text-center space-y-2 text-xs text-[#9C281E]">
          <Shield className="h-6 w-6 mx-auto" />
          <p className="font-semibold">Group Chat Access Restricted</p>
          <p>{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!state) {
    return (
      <Card>
        <CardContent className="p-6 text-xs text-[#4B5A70]">
          Connecting to cohort group chat...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-[#C6E2E6]">
      <CardHeader className="border-b border-[#E6E0D4] bg-[#FAF8F4]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="teal">Confirmed Cohort Group Chat</Badge>
              <Badge variant="neutral">{state.participants.length} joined</Badge>
            </div>
            <CardTitle className="mt-2 text-lg">{state.room.eventName}</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-3 text-xs mt-1">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {state.room.eventDate} · {state.room.eventTime}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {state.room.eventCity} — {state.room.eventVenue}
              </span>
            </CardDescription>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(state.room.eventVenue)}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-[#1C6E7D] hover:underline inline-flex items-center gap-1"
          >
            Open Venue Map
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {state.room.announcement && (
          <div className="mt-3 rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-3 text-xs text-[#9A5810] flex items-start gap-2">
            <Megaphone className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Organiser Note: </span>
              {state.room.announcement}
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="p-0 grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Messages stream */}
        <div className="lg:col-span-8 flex flex-col h-[420px] border-b lg:border-b-0 lg:border-r border-[#E6E0D4]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F4]/50">
            {state.messages.map((msg) => {
              const isMine = session?.userId === msg.senderId;
              if (msg.messageType === "system") {
                return (
                  <p
                    key={msg.id}
                    className="text-center text-[11px] text-[#69778B] py-1"
                  >
                    {msg.body}
                  </p>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[85%] rounded-2xl p-3 text-xs space-y-1",
                    msg.messageType === "announcement"
                      ? "bg-[#FDF5E9] border border-[#F3DCBA] text-[#122138] mx-auto w-full max-w-full"
                      : isMine
                      ? "ml-auto bg-[#1C6E7D] text-white"
                      : "bg-white border border-[#E6E0D4] text-[#122138]"
                  )}
                >
                  <div className="flex items-center justify-between gap-3 text-[10px] opacity-80">
                    <span className="font-semibold">
                      {msg.senderDisplayName}
                      {msg.messageType === "announcement" ? " · ANNOUNCEMENT" : ""}
                    </span>
                    <span>{formatShortDate(msg.createdAt)}</span>
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                  {!isMine && msg.messageType !== "announcement" && (
                    <div className="flex items-center gap-3 pt-1 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setReportTargetId(msg.id)}
                        className="inline-flex items-center gap-1 text-[#69778B] hover:text-[#C0362C] cursor-pointer"
                      >
                        <Flag className="h-3 w-3" />
                        Report
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleBlockUser(msg.senderId, msg.senderDisplayName)
                        }
                        className="inline-flex items-center gap-1 text-[#69778B] hover:text-[#C0362C] cursor-pointer"
                      >
                        <Ban className="h-3 w-3" />
                        Block
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-white border-t border-[#E6E0D4] flex gap-2"
          >
            <Input
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Write a message to this event cohort (only confirmed attendees see this)..."
              maxLength={1000}
            />
            <Button type="submit" variant="primary" disabled={sending}>
              <Send className="h-4 w-4" />
              Send
            </Button>
          </form>
        </div>

        {/* Right: Permitted Participant Display Names Only */}
        <div className="lg:col-span-4 p-4 space-y-3 bg-white overflow-y-auto max-h-[420px]">
          <p className="text-xs font-semibold text-[#122138] flex items-center gap-1.5">
            <Users className="h-4 w-4 text-[#1C6E7D]" />
            Cohort Participants
          </p>
          <p className="text-[11px] text-[#69778B]">
            Private email addresses and phone numbers are never shared inside group chats.
          </p>
          <div className="space-y-1.5">
            {state.participants.map((p) => (
              <div
                key={p.userId}
                className="flex items-center justify-between rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#122138]">{p.displayName}</p>
                  <p className="text-[11px] text-[#69778B]">{p.city}</p>
                </div>
                <Badge variant={p.role === "organizer" ? "coral" : "neutral"}>
                  {p.role === "organizer" ? "Organiser" : "Confirmed"}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </CardContent>

      {/* Report Modal */}
      <Dialog
        open={Boolean(reportTargetId)}
        onOpenChange={(open) => !open && setReportTargetId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Chat Message</DialogTitle>
            <DialogDescription>
              Reported messages are queued immediately for moderator review.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="space-y-3 mt-2">
            <Textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Explain why this message violates respectful community conduct..."
              required
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportTargetId(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Submit Report
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
