"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Info,
  Lightbulb,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useToast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { generateDemoCoachingFeedback } from "@/lib/coach/engine";
import { generateAdaptivePartnerReply } from "@/lib/practice/engine";
import { cn } from "@/lib/utils";
import {
  CoachingFeedback,
  PracticeScenario,
  PracticeSessionRecord,
  PracticeTurn,
} from "@/types/verbalrise";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export function PracticeSimulator({
  scenario,
  onExit,
}: {
  scenario: PracticeScenario;
  onExit: () => void;
}) {
  const { savePracticeSession } = useApp();
  const { pushToast } = useToast();

  const [sessionId, setSessionId] = React.useState(() => `sess-${Date.now().toString(36)}`);
  const [startedAt, setStartedAt] = React.useState(() => new Date().toISOString());
  const [stageIndex, setStageIndex] = React.useState(0);
  const [turns, setTurns] = React.useState<PracticeTurn[]>(() => [
    {
      id: `turn-open-${Date.now().toString(36)}`,
      speaker: "partner",
      text: scenario.openingLine,
      timestamp: new Date().toISOString(),
      inputMethod: "text",
    },
  ]);
  const [draft, setDraft] = React.useState("");
  const [usedVoiceForDraft, setUsedVoiceForDraft] = React.useState(false);
  const [showTips, setShowTips] = React.useState(false);
  const [observationNote, setObservationNote] = React.useState<string | null>(null);
  const [readyForFeedback, setReadyForFeedback] = React.useState(false);
  const [loadingFeedback, setLoadingFeedback] = React.useState(false);
  const [feedback, setFeedback] = React.useState<CoachingFeedback | null>(null);
  const [recording, setRecording] = React.useState(false);
  const [voiceMessage, setVoiceMessage] = React.useState<string | null>(null);

  const recognitionRef = React.useRef<BrowserSpeechRecognition | null>(null);
  const baseDraftRef = React.useRef("");
  const scrollAnchorRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns.length, feedback]);

  React.useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  function persistSession(
    nextTurns: PracticeTurn[],
    status: PracticeSessionRecord["status"],
    nextFeedback?: CoachingFeedback
  ) {
    const elapsedMins = Math.max(
      1,
      Math.round((Date.now() - new Date(startedAt).getTime()) / 60000)
    );
    savePracticeSession({
      id: sessionId,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      category: scenario.category,
      difficulty: scenario.difficulty,
      skillFocus: scenario.skillFocus,
      startedAt,
      completedAt: status === "completed" ? new Date().toISOString() : undefined,
      durationMinutes: elapsedMins,
      turns: nextTurns,
      status,
      feedback: nextFeedback,
    });
  }

  function handleRestart() {
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
    }
    const nowIso = new Date().toISOString();
    setSessionId(`sess-${Date.now().toString(36)}`);
    setStartedAt(nowIso);
    setStageIndex(0);
    setTurns([
      {
        id: `turn-open-${Date.now().toString(36)}`,
        speaker: "partner",
        text: scenario.openingLine,
        timestamp: nowIso,
        inputMethod: "text",
      },
    ]);
    setDraft("");
    setUsedVoiceForDraft(false);
    setObservationNote(null);
    setReadyForFeedback(false);
    setFeedback(null);
    pushToast({ tone: "info", title: "Scenario restarted" });
  }

  function handleToggleVoice() {
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      setVoiceMessage("Recording stopped. Review or edit the transcript before sending.");
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!SpeechCtor) {
      setVoiceMessage(
        "Browser speech-to-text is not supported here. Please type your response manually."
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.continuous = true;
      baseDraftRef.current = draft.trim();

      recognition.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i][0];
          if (item?.transcript) parts.push(item.transcript.trim());
        }
        if (parts.length > 0) {
          const spoken = parts.join(" ");
          const base = baseDraftRef.current;
          setDraft(base ? `${base} ${spoken}` : spoken);
          setUsedVoiceForDraft(true);
        }
      };

      recognition.onerror = (event) => {
        setRecording(false);
        setVoiceMessage(
          event.error === "not-allowed"
            ? "Microphone permission was declined. You can continue typing your response below."
            : "Could not transcribe audio clearly. Please edit or type manually."
        );
      };

      recognition.onend = () => {
        setRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setRecording(true);
      setVoiceMessage("Listening via your browser microphone... Click Stop when finished.");
    } catch {
      setRecording(false);
      setVoiceMessage("Could not start microphone transcription. Manual typing remains ready.");
    }
  }

  function handleSendTurn(e: React.FormEvent) {
    e.preventDefault();
    if (feedback || loadingFeedback) {
      return;
    }
    const cleaned = draft.trim();
    if (!cleaned) {
      pushToast({
        tone: "error",
        title: "Enter a response first",
        description: "Write or transcribe what you would say next.",
      });
      return;
    }

    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
    }

    const userTurn: PracticeTurn = {
      id: `turn-u-${Date.now().toString(36)}`,
      speaker: "user",
      text: cleaned,
      timestamp: new Date().toISOString(),
      inputMethod: usedVoiceForDraft ? "voice-transcript" : "text",
    };

    const withUser = [...turns, userTurn];
    const reply = generateAdaptivePartnerReply(
      scenario,
      withUser,
      cleaned,
      stageIndex
    );

    const partnerTurn: PracticeTurn = {
      id: `turn-p-${Date.now().toString(36)}-r`,
      speaker: "partner",
      text: reply.partnerReply,
      timestamp: new Date().toISOString(),
      inputMethod: "text",
    };

    const nextTurns = [...withUser, partnerTurn];
    setTurns(nextTurns);
    setStageIndex(reply.nextStageIndex);
    setReadyForFeedback(reply.readyForFeedback);
    setObservationNote(reply.detectedObservation);
    setDraft("");
    setUsedVoiceForDraft(false);
    persistSession(nextTurns, "in-progress");
  }

  async function handleGenerateFeedback() {
    const userTurnCount = turns.filter((t) => t.speaker === "user").length;
    if (userTurnCount === 0) {
      pushToast({
        tone: "error",
        title: "Submit at least one response",
        description: "Reply to the prompt before requesting coaching feedback.",
      });
      return;
    }

    setLoadingFeedback(true);
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: scenario.id,
          turns,
        }),
      });
      if (!response.ok) {
        throw new Error("Coach API returned error");
      }
      const data = (await response.json()) as { feedback: CoachingFeedback };
      setFeedback(data.feedback);
      persistSession(turns, "completed", data.feedback);
      pushToast({
        tone: "success",
        title: "Coaching feedback ready",
        description: "Session saved to your practice history.",
      });
    } catch {
      // Offline / fallback safety: run deterministic local engine directly
      const localFeedback = generateDemoCoachingFeedback(scenario, turns);
      setFeedback(localFeedback);
      persistSession(turns, "completed", localFeedback);
      pushToast({
        tone: "info",
        title: "Generated local demo coaching",
        description: "Saved to your practice history.",
      });
    } finally {
      setLoadingFeedback(false);
    }
  }

  const userTurnsCount = turns.filter((t) => t.speaker === "user").length;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" size="sm" onClick={onExit}>
          <ArrowLeft className="h-4 w-4" />
          Back to Scenarios
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowTips((t) => !t)}
          >
            <Lightbulb className="h-4 w-4 text-[#B96F1A]" />
            {showTips ? "Hide Coaching Hints" : "Show Hints"}
          </Button>
          <Button variant="outline" size="sm" onClick={handleRestart}>
            <RotateCcw className="h-4 w-4" />
            Restart
          </Button>
        </div>
      </div>

      {/* Scenario Context Brief */}
      <Card className="bg-white">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">{scenario.category}</Badge>
              <Badge variant="neutral">{scenario.difficulty}</Badge>
              <span className="font-mono-num text-xs text-[#69778B]">
                ~{scenario.estimatedMinutes} min • Round {stageIndex + 1} of{" "}
                {scenario.stages.length}
              </span>
            </div>
            <Badge variant="coral">{scenario.skillFocus}</Badge>
          </div>

          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#122138]">
              {scenario.title}
            </h1>
            <p className="text-sm text-[#4B5A70] mt-2 leading-relaxed">
              {scenario.context}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
              <p className="font-semibold text-[#122138]">Your Role</p>
              <p className="text-[#4B5A70] mt-0.5">{scenario.userRole}</p>
            </div>
            <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
              <p className="font-semibold text-[#122138]">Speaking With</p>
              <p className="text-[#4B5A70] mt-0.5">
                {scenario.otherPersonName} ({scenario.otherRole})
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
              <p className="font-semibold text-[#122138]">Learning Objective</p>
              <p className="text-[#4B5A70] mt-0.5">{scenario.learningObjective}</p>
            </div>
          </div>

          {showTips ? (
            <div className="rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-4 text-xs text-[#9A5810] space-y-1.5">
              <p className="font-semibold">Before you reply, keep in mind:</p>
              <ul className="list-disc pl-4 space-y-1">
                {scenario.coachingTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Multi-turn Conversation Workspace */}
      <Card>
        <CardHeader className="border-b border-[#E6E0D4] pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">Interactive Simulation Thread</CardTitle>
            <span className="text-xs text-[#4B5A70]">
              {userTurnsCount} {userTurnsCount === 1 ? "reply" : "replies"} submitted
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {turns.map((turn) => {
              const isUser = turn.speaker === "user";
              return (
                <div
                  key={turn.id}
                  className={cn(
                    "rounded-2xl p-4 text-sm leading-relaxed",
                    isUser
                      ? "ml-4 sm:ml-12 bg-[#EAF4F5] border border-[#C6E2E6] text-[#122138]"
                      : "mr-4 sm:mr-12 bg-[#FAF8F4] border border-[#E6E0D4] text-[#122138]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={cn(
                        "text-[11px] font-semibold uppercase tracking-wide",
                        isUser ? "text-[#145460]" : "text-[#69778B]"
                      )}
                    >
                      {isUser ? "You" : scenario.otherPersonName}
                    </span>
                    {isUser && turn.inputMethod === "voice-transcript" ? (
                      <Badge variant="neutral">Voice Transcript</Badge>
                    ) : null}
                  </div>
                  <p>{turn.text}</p>
                </div>
              );
            })}
            <div ref={scrollAnchorRef} />
          </div>

          {observationNote ? (
            <div className="rounded-xl bg-[#F3EFE7] px-3.5 py-2 text-xs text-[#4B5A70] flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#1C6E7D] shrink-0" />
              <span>{observationNote}</span>
            </div>
          ) : null}

          {/* Response Form or Completed Session Guard */}
          {feedback ? (
            <div className="rounded-xl border border-[#C4E3D4] bg-[#ECF6F1] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#1E5C44]">
                <p className="font-semibold">Simulation round saved with coaching feedback</p>
                <p className="mt-0.5">
                  Review your breakdown below, or click Retry Scenario to start a fresh attempt.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={handleRestart}>
                <RotateCcw className="h-3.5 w-3.5" />
                Retry Scenario
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSendTurn} className="space-y-3 pt-2 border-t border-[#E6E0D4]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="sim-reply"
                  className="text-xs font-semibold text-[#122138]"
                >
                  Your Spoken / Written Response
                </label>

                <Button
                  type="button"
                  variant={recording ? "danger" : "outline"}
                  size="sm"
                  onClick={handleToggleVoice}
                >
                  {recording ? (
                    <>
                      <MicOff className="h-3.5 w-3.5" />
                      Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5" />
                      Voice Input (Optional)
                    </>
                  )}
                </Button>
              </div>

              {voiceMessage ? (
                <p
                  role="status"
                  className={cn(
                    "text-xs rounded-lg px-3 py-2 border",
                    recording
                      ? "bg-[#FDF0EB] border-[#F6D3C6] text-[#B8431D]"
                      : "bg-[#FAF8F4] border-[#E6E0D4] text-[#4B5A70]"
                  )}
                >
                  {voiceMessage}
                </p>
              ) : null}

              <Textarea
                id="sim-reply"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Respond directly to ${scenario.otherPersonName}... (Include concrete specifics, transitions, or a clarifying question.)`}
                className="min-h-[110px]"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#69778B]">
                  Partner replies adapt to the details, clarity, and structure in your message.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant={readyForFeedback ? "teal" : "outline"}
                    disabled={userTurnsCount === 0 || loadingFeedback}
                    onClick={handleGenerateFeedback}
                  >
                    {loadingFeedback
                      ? "Analysing responses..."
                      : "Generate Coaching Feedback"}
                  </Button>
                  <Button type="submit" variant="primary" disabled={loadingFeedback}>
                    Send Response
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Coaching Feedback Panel */}
      {feedback ? (
        <Card className="border-[#1C6E7D]/50 bg-white">
          <CardHeader className="border-b border-[#E6E0D4] pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-[#267355]" />
                <CardTitle>Coaching Feedback Breakdown</CardTitle>
              </div>
              <Badge variant="neutral">{feedback.providerLabel}</Badge>
            </div>
            <div className="mt-2 rounded-xl bg-[#FAF8F4] border border-[#E6E0D4] p-3 text-xs text-[#4B5A70] flex items-start gap-2">
              <Info className="h-4 w-4 text-[#1C6E7D] shrink-0 mt-0.5" />
              <span>
                Transparent demo analysis: scores reflect observable textual signals across your {feedback.signals.wordCount} submitted words (structure markers, examples/numbers, filler phrases, and scenario alignment). It does not evaluate vocal pitch, eye contact, or psychological traits.
              </span>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-6 space-y-6">
            {/* 4 Dimension Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {feedback.dimensions.map((dim) => (
                <div
                  key={dim.key}
                  className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm font-semibold text-[#122138]">
                    <span>{dim.label}</span>
                    <span className="font-mono-num text-[#1C6E7D]">{dim.score}/100</span>
                  </div>
                  <Progress
                    value={dim.score}
                    tone={dim.score >= 75 ? "success" : dim.score >= 55 ? "teal" : "coral"}
                  />
                  <p className="text-xs text-[#4B5A70]">{dim.note}</p>
                </div>
              ))}
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#C4E3D4] bg-[#ECF6F1]/70 p-4 space-y-2">
                <h3 className="text-sm font-semibold text-[#1E5C44]">
                  What worked well
                </h3>
                <ul className="space-y-1.5 text-xs text-[#1E5C44] list-disc pl-4">
                  {feedback.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#F3DCBA] bg-[#FDF5E9]/70 p-4 space-y-2">
                <h3 className="text-sm font-semibold text-[#9A5810]">
                  Where to tighten next
                </h3>
                <ul className="space-y-1.5 text-xs text-[#9A5810] list-disc pl-4">
                  {feedback.weaknesses.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Pointers + Example + Next Action */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#122138] mb-2">
                  Practical Improvement Pointers
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-[#4B5A70] list-disc pl-5">
                  {feedback.improvementPointers.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#C6E2E6] bg-[#EAF4F5]/70 p-4 space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#145460]">
                  Example of a Stronger Response
                </h3>
                <p className="text-sm text-[#122138] leading-relaxed">
                  &ldquo;{feedback.strongerExample}&rdquo;
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B8431D]">
                    One Action to Practise Next
                  </p>
                  <p className="text-sm font-medium text-[#122138] mt-1">
                    {feedback.nextAction}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={handleRestart}>
                    Retry Scenario
                  </Button>
                  <Link href="/app/missions">
                    <Button variant="primary" size="sm">
                      Go to Missions
                      <Compass className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
