"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  AudioLines,
  Lock,
  Mic,
  MicOff,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  MicAccessError,
  MicPermissionState,
  VoiceRecorderSession,
} from "@/lib/voice/recorder";
import { PracticeScenario } from "@/types/verbalrise";

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface VoiceAnalysisResponse {
  id: string;
  attemptNumber: number;
  analysisTier: "basic" | "advanced";
  providerMode: string;
  hasStoredAudio: boolean;
  overallScore: number;
  parameterScores: Record<string, number>;
  telemetry: {
    durationSeconds: number;
    wordsPerMinute: number;
    fillerCount: number;
    fillerWordsFound: string[];
    pauseCount: number;
    avgPauseMs: number;
    longestPauseMs: number;
    rmsStdDevDb: number | null;
    pitchRangeHz: number | null;
    measurementSource: string;
  };
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  suggestedExercises: string[];
  comparison: {
    previousAttemptNumber: number;
    previousScore: number;
    scoreDelta: number;
    wpmDelta: number;
    fillerDelta: number;
  } | null;
  disclaimer: string;
}

const SCORE_LABELS: Record<string, string> = {
  speakingPace: "Speaking Pace",
  pauseControl: "Pause Control",
  fillerControl: "Filler Word Control",
  clarity: "Clarity & Specificity",
  pronunciationIntelligibility: "Intelligibility",
  volumeConsistency: "Volume Consistency",
  pitchVariation: "Pitch Variation & Intonation",
  fluency: "Speech Fluency",
  answerStructure: "Answer Structure",
  relevance: "Prompt Relevance",
  hesitationControl: "Hesitation Control",
};

export function VoicePracticeStudio({
  scenario,
  practiceSessionId,
}: {
  scenario: PracticeScenario;
  practiceSessionId?: string | null;
}) {
  const { session, refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [consentChecked, setConsentChecked] = React.useState(false);
  const [micState, setMicState] = React.useState<MicPermissionState>("idle");
  const [micError, setMicError] = React.useState<string | null>(null);
  const [liveLevel, setLiveLevel] = React.useState(0);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [transcript, setTranscript] = React.useState("");
  const [recordedBlob, setRecordedBlob] = React.useState<Blob | null>(null);
  const [localAudioUrl, setLocalAudioUrl] = React.useState<string | null>(null);
  const [recordedTelemetry, setRecordedTelemetry] = React.useState<
    VoiceAnalysisResponse["telemetry"] | null
  >(null);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [analysis, setAnalysis] = React.useState<VoiceAnalysisResponse | null>(null);
  const [planLimitError, setPlanLimitError] = React.useState<string | null>(null);

  const recorderRef = React.useRef<VoiceRecorderSession | null>(null);
  const recognitionRef = React.useRef<BrowserSpeechRecognition | null>(null);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [localAudioUrl]);

  async function handleStartRecording() {
    if (!consentChecked) {
      setMicError(
        "Confirm explicit voice processing consent first before enabling the microphone."
      );
      return;
    }

    setMicError(null);
    setMicState("requesting");
    setPlanLimitError(null);

    const rec = new VoiceRecorderSession();
    try {
      await rec.start((level) => setLiveLevel(level));
      recorderRef.current = rec;
      setMicState("recording");
      setElapsedSeconds(0);
      setRecordedBlob(null);
      if (localAudioUrl) {
        URL.revokeObjectURL(localAudioUrl);
        setLocalAudioUrl(null);
      }

      if (timerRef.current) window.clearInterval(timerRef.current);
      timerRef.current = window.setInterval(() => {
        setElapsedSeconds((s) => s + 1);
      }, 1000);

      // Start browser speech recognition transcript alongside audio capture if available
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor;
        webkitSpeechRecognition?: SpeechRecognitionCtor;
      };
      const SR = win.SpeechRecognition ?? win.webkitSpeechRecognition;
      if (SR) {
        const recognition = new SR();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-IN";
        const base = transcript.trim();
        let finalized = "";

        recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const item = event.results[i];
            if (item.isFinal) {
              finalized += `${item[0].transcript.trim()} `;
            } else {
              interim += item[0].transcript;
            }
          }
          setTranscript(`${base ? `${base} ` : ""}${finalized}${interim}`.trim());
        };
        recognition.onerror = () => {
          // SpeechRecognition can stall offline while MediaRecorder continues capturing audio
        };
        recognition.start();
        recognitionRef.current = recognition;
      }
    } catch (err) {
      if (err instanceof MicAccessError) {
        setMicState(err.state);
        setMicError(err.message);
      } else {
        setMicState("unavailable");
        setMicError("Could not access microphone.");
      }
    }
  }

  async function handleStopRecording() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;

    if (!recorderRef.current) {
      setMicState("ready");
      return;
    }

    const result = await recorderRef.current.stop(transcript);
    recorderRef.current = null;
    setLiveLevel(0);
    setMicState("ready");
    setRecordedTelemetry(result.telemetry);
    if (result.blob) {
      setRecordedBlob(result.blob);
      setLocalAudioUrl(URL.createObjectURL(result.blob));
    }
  }

  async function handleAnalyzeDelivery() {
    if (!consentChecked) {
      setMicError("Please confirm voice consent first.");
      return;
    }
    if (transcript.trim().length < 8) {
      setMicError(
        "Speak using your microphone or enter/edit at least one sentence of spoken response transcript."
      );
      return;
    }

    setAnalyzing(true);
    setMicError(null);
    setPlanLimitError(null);

    try {
      const formData = new FormData();
      formData.append("scenarioId", scenario.id);
      if (practiceSessionId) {
        formData.append("practiceSessionId", practiceSessionId);
      }
      formData.append("transcript", transcript.trim());
      formData.append("confirmVoiceConsent", "true");
      formData.append(
        "telemetry",
        JSON.stringify(
          recordedTelemetry ?? {
            durationSeconds: Math.max(5, elapsedSeconds || Math.round(transcript.split(/\s+/).length / 2.2)),
            measurementSource: "transcript-only",
          }
        )
      );
      if (recordedBlob) {
        formData.append("audio", recordedBlob, "attempt.webm");
      }

      const res = await fetch("/api/voice/analyze", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 402) {
          setPlanLimitError(json.error);
        } else {
          setMicError(json.error || "Voice delivery analysis failed.");
        }
        return;
      }

      setAnalysis(json.analysis);
      await refreshWorkspace();
      pushToast({
        tone: "success",
        title: `Voice analysis ready (${json.analysis.overallScore}/100)`,
      });
    } catch {
      setMicError("Network error running voice delivery analysis.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleDeleteStoredRecording() {
    if (!analysis) return;
    const res = await fetch(`/api/voice/${analysis.id}/audio`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAnalysis((prev) => (prev ? { ...prev, hasStoredAudio: false } : null));
      pushToast({
        tone: "info",
        title: "Voice audio recording permanently deleted",
      });
    }
  }

  return (
    <Card className="border-[#C6E2E6]">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="teal">AI Voice Delivery Studio</Badge>
              <Badge variant={session?.limits.advancedVoiceAnalysis ? "coral" : "neutral"}>
                {session?.limits.advancedVoiceAnalysis
                  ? "Advanced 11-Metric Analysis Active"
                  : "Free Plan Basic Check (2/mo)"}
              </Badge>
            </div>
            <CardTitle className="mt-2">
              Practise answering out loud & analyse speaking delivery
            </CardTitle>
            <CardDescription>
              Measures pace, pauses, filler words, vocal volume consistency, pitch variation, fluency, and structure. Text practice always remains available below if you decline mic access.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Consent & Privacy Guard */}
        <label className="flex items-start gap-2.5 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 text-xs text-[#4B5A70] cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[#1C6E7D]"
          />
          <span>
            <span className="font-semibold text-[#122138]">Explicit Voice Privacy Consent: </span>
            Recordings are captured strictly when I press Start, stored privately for my personal review, never used as voiceprint authentication, and can be permanently deleted by me anytime.
          </span>
        </label>

        {/* Microphone status + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E0D4] bg-white p-3.5">
          <div className="flex items-center gap-3">
            <span
              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                micState === "recording"
                  ? "bg-[#FDF0EA] text-[#E46036]"
                  : micState === "denied"
                  ? "bg-[#FDF2F2] text-[#C0362C]"
                  : "bg-[#EAF4F5] text-[#1C6E7D]"
              }`}
            >
              {micState === "denied" ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </span>
            <div>
              <p className="text-xs font-semibold text-[#122138]">
                Microphone Status:{" "}
                <span className="uppercase tracking-wide">
                  {micState === "recording"
                    ? `Recording (${elapsedSeconds}s)`
                    : micState === "denied"
                    ? "Permission Denied"
                    : micState === "unavailable"
                    ? "Unavailable"
                    : micState === "ready"
                    ? "Recorded Clip Ready"
                    : "Idle (Click to request permission)"}
                </span>
              </p>
              {micState === "recording" ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <Progress value={liveLevel} className="w-32 h-2" />
                  <span className="text-[11px] font-mono-num text-[#1C6E7D]">
                    Level {liveLevel}%
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-[#69778B]">
                  Mic permission is only requested when you explicitly click Record or Retry.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {micState === "recording" ? (
              <Button
                type="button"
                variant="primary"
                onClick={handleStopRecording}
              >
                <Square className="h-4 w-4" />
                Stop Recording
              </Button>
            ) : (
              <Button
                type="button"
                variant={micState === "denied" ? "secondary" : "teal"}
                onClick={handleStartRecording}
              >
                {micState === "denied" ? (
                  <RefreshCw className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
                {micState === "denied"
                  ? "Retry Microphone Permission"
                  : "Allow Microphone & Record"}
              </Button>
            )}
          </div>
        </div>

        {/* Denied Permission Guided Recovery */}
        {micState === "denied" && (
          <div className="rounded-xl border border-[#F3B7B2] bg-[#FDF2F2] p-3.5 text-xs text-[#9C281E] space-y-1.5">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" />
              Microphone permission is blocked in your browser
            </p>
            <p>
              1. Click the padlock or tune icon in your browser address bar next to the URL.
              2. Switch <strong>Microphone</strong> from Block to <strong>Allow</strong>.
              3. Click <strong>Retry Microphone Permission</strong> above — or simply type/edit your answer below to continue using text practice seamlessly.
            </p>
          </div>
        )}

        {micError && micState !== "denied" && (
          <p className="text-xs font-medium text-[#C0362C]">{micError}</p>
        )}

        {planLimitError && (
          <div className="rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A5810]">
            <div className="flex items-start gap-2">
              <Lock className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{planLimitError}</span>
            </div>
            <Link href="/pricing">
              <Button size="sm" variant="primary">
                Upgrade Plan
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        )}

        {/* Local playback before submitting */}
        {localAudioUrl && (
          <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#122138] flex items-center gap-1.5">
              <AudioLines className="h-4 w-4 text-[#1C6E7D]" />
              Preview Recorded Clip ({recordedTelemetry?.durationSeconds ?? elapsedSeconds}s)
            </span>
            <audio controls src={localAudioUrl} className="h-8 max-w-full" />
          </div>
        )}

        {/* Spoken Transcript Review / Manual Fallback */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#122138]">
            Spoken Transcript (auto-transcribed during recording or editable as text fallback)
          </label>
          <Textarea
            rows={4}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Record your answer to auto-fill, or type/paste your spoken practice answer to analyse pace and structure..."
          />
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-[#69778B]">
              Speak naturally for 20–90 seconds addressing &ldquo;{scenario.learningObjective}&rdquo;.
            </span>
            <Button
              type="button"
              variant="primary"
              disabled={analyzing || micState === "recording"}
              onClick={handleAnalyzeDelivery}
            >
              <Sparkles className="h-4 w-4" />
              {analyzing ? "Analysing Voice Delivery..." : "Analyse Voice Delivery"}
            </Button>
          </div>
        </div>

        {/* Voice Delivery Results */}
        {analysis && (
          <div className="rounded-2xl border border-[#C6E2E6] bg-[#FAF8F4] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6E0D4] pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="teal">Attempt #{analysis.attemptNumber}</Badge>
                  <Badge variant="neutral">
                    {analysis.providerMode === "ai-gateway" ||
                    analysis.providerMode === "gemini-direct"
                      ? "AI + Web Audio Telemetry"
                      : "Acoustic Telemetry Coach"}
                  </Badge>
                </div>
                <p className="text-xs text-[#4B5A70] mt-1.5">
                  Measured Pace: <strong>{analysis.telemetry.wordsPerMinute} WPM</strong> · Pauses:{" "}
                  <strong>{analysis.telemetry.pauseCount}</strong> · Fillers:{" "}
                  <strong>{analysis.telemetry.fillerCount}</strong>
                  {analysis.telemetry.rmsStdDevDb !== null &&
                    ` · Volume Spread: ${analysis.telemetry.rmsStdDevDb} dB`}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wide text-[#69778B]">
                  Voice Delivery Score
                </p>
                <p className="font-mono-num text-3xl font-bold text-[#1C6E7D]">
                  {analysis.overallScore}/100
                </p>
              </div>
            </div>

            {analysis.comparison && (
              <div className="rounded-xl border border-[#C3E5D5] bg-[#EDF7F2] px-3.5 py-2.5 text-xs text-[#1E6045]">
                <strong>Compared to Attempt #{analysis.comparison.previousAttemptNumber}: </strong>
                Overall {analysis.comparison.scoreDelta >= 0 ? "+" : ""}
                {analysis.comparison.scoreDelta} pts · Pace{" "}
                {analysis.comparison.wpmDelta >= 0 ? "+" : ""}
                {analysis.comparison.wpmDelta} WPM · Fillers{" "}
                {analysis.comparison.fillerDelta >= 0 ? "+" : ""}
                {analysis.comparison.fillerDelta}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {Object.entries(analysis.parameterScores).map(([key, score]) => (
                <div
                  key={key}
                  className="rounded-lg border border-[#E6E0D4] bg-white p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#122138]">
                      {SCORE_LABELS[key] ?? key}
                    </span>
                    <span className="font-mono-num font-bold text-[#1C6E7D]">
                      {score}%
                    </span>
                  </div>
                  <Progress value={score} className="h-1.5" />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#C3E5D5] bg-white p-3 space-y-1">
                <p className="font-semibold text-[#1E6045]">Delivery Strengths</p>
                <ul className="list-disc pl-4 space-y-1 text-[#4B5A70]">
                  {analysis.strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[#F3DCBA] bg-white p-3 space-y-1">
                <p className="font-semibold text-[#9A5810]">Where to Improve</p>
                <ul className="list-disc pl-4 space-y-1 text-[#4B5A70]">
                  {analysis.improvements.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-[#E6E0D4] bg-white p-3 text-xs space-y-1.5">
              <p className="font-semibold text-[#122138]">Actionable Recommendations & Exercises</p>
              <ul className="list-disc pl-4 space-y-1 text-[#4B5A70]">
                {analysis.recommendations.map((r) => (
                  <li key={r}>{r}</li>
                ))}
                {analysis.suggestedExercises.map((ex) => (
                  <li key={ex} className="font-medium text-[#1C6E7D]">
                    Exercise: {ex}
                  </li>
                ))}
              </ul>
            </div>

            {analysis.hasStoredAudio && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <audio controls src={`/api/voice/${analysis.id}/audio`} className="h-8" />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleDeleteStoredRecording}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#C0362C]" />
                  Delete Stored Audio
                </Button>
              </div>
            )}

            <p className="text-[11px] text-[#69778B] flex items-start gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#1C6E7D]" />
              {analysis.disclaimer}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
