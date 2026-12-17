import type { VoiceAcousticTelemetry } from "@/db/schema";

export type MicPermissionState =
  | "idle"
  | "requesting"
  | "recording"
  | "paused"
  | "denied"
  | "unavailable"
  | "ready";

interface AcousticSampleFrame {
  rmsDb: number;
  pitchHz: number | null;
  isVoiced: boolean;
  tsMs: number;
}

export interface RecordedVoiceResult {
  blob: Blob | null;
  mimeType: string;
  durationSeconds: number;
  telemetry: VoiceAcousticTelemetry;
}

/**
 * Estimates fundamental pitch (Hz) on a single AudioContext buffer using bounded autocorrelation.
 * Returns null for quiet or unvoiced noise segments.
 */
function estimatePitchAutocorrelation(
  buffer: Float32Array<ArrayBuffer>,
  sampleRate: number
): number | null {
  const size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.015) return null;

  let r1 = 0;
  let r2 = size - 1;
  const threshold = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < threshold) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < threshold) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buffer.subarray(r1, r2);
  const len = trimmed.length;
  if (len < 32) return null;

  const correlations = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    let sum = 0;
    for (let j = 0; j < len - i; j++) {
      sum += trimmed[j] * trimmed[j + i];
    }
    correlations[i] = sum;
  }

  let dip = 0;
  while (dip + 1 < len && correlations[dip] > correlations[dip + 1]) {
    dip++;
  }

  let maxVal = -1;
  let maxLag = -1;
  for (let i = dip; i < len; i++) {
    if (correlations[i] > maxVal) {
      maxVal = correlations[i];
      maxLag = i;
    }
  }

  if (maxLag <= 0) return null;
  const freq = sampleRate / maxLag;
  if (freq < 65 || freq > 420) return null;
  return Math.round(freq);
}

export class VoiceRecorderSession {
  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private intervalId: number | null = null;
  private chunks: BlobPart[] = [];
  private frames: AcousticSampleFrame[] = [];
  private startedAt = 0;
  private mimeType = "audio/webm";
  private onLevelCallback?: (db: number) => void;

  async start(onLevel?: (normalizedLevel: number) => void): Promise<void> {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      throw new MicAccessError(
        "Microphone capture is unavailable in this browser.",
        "unavailable"
      );
    }

    this.onLevelCallback = onLevel;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
    } catch (err) {
      const domName = err instanceof DOMException ? err.name : "";
      if (domName === "NotAllowedError" || domName === "PermissionDeniedError") {
        throw new MicAccessError(
          "Microphone access was denied. Enable the microphone icon in your browser address bar, then click Retry.",
          "denied"
        );
      }
      if (domName === "NotFoundError" || domName === "DevicesNotFoundError") {
        throw new MicAccessError(
          "No working microphone device was detected on your system.",
          "unavailable"
        );
      }
      throw new MicAccessError(
        "Unable to start microphone recording. You can still enter your response by text.",
        "unavailable"
      );
    }

    const preferredTypes = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg",
    ];
    this.mimeType =
      preferredTypes.find(
        (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)
      ) ?? "audio/webm";

    this.chunks = [];
    this.frames = [];
    this.startedAt = Date.now();

    if (typeof MediaRecorder !== "undefined") {
      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType: this.mimeType });
      this.mediaRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      };
      this.mediaRecorder.start(250);
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(this.stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
      source.connect(this.analyser);

      const buf = new Float32Array(this.analyser.fftSize) as Float32Array<ArrayBuffer>;
      this.intervalId = window.setInterval(() => {
        if (!this.analyser || !this.audioContext) return;
        this.analyser.getFloatTimeDomainData(buf);
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          sumSq += buf[i] * buf[i];
        }
        const rms = Math.sqrt(sumSq / buf.length);
        const rmsDb = Math.max(-70, Math.round(20 * Math.log10(Math.max(rms, 1e-5)) * 10) / 10);
        const isVoiced = rms > 0.015;
        const pitchHz = isVoiced
          ? estimatePitchAutocorrelation(buf, this.audioContext.sampleRate)
          : null;

        this.frames.push({
          rmsDb,
          pitchHz,
          isVoiced,
          tsMs: Date.now() - this.startedAt,
        });

        const norm = Math.min(100, Math.max(0, Math.round(((rmsDb + 60) / 50) * 100)));
        this.onLevelCallback?.(norm);
      }, 60);
    }
  }

  async stop(transcript: string): Promise<RecordedVoiceResult> {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }

    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - this.startedAt) / 1000)
    );

    const blob = await new Promise<Blob | null>((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === "inactive") {
        resolve(
          this.chunks.length > 0 ? new Blob(this.chunks, { type: this.mimeType }) : null
        );
        return;
      }
      this.mediaRecorder.onstop = () => {
        resolve(
          this.chunks.length > 0 ? new Blob(this.chunks, { type: this.mimeType }) : null
        );
      };
      this.mediaRecorder.stop();
    });

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      await this.audioContext.close().catch(() => undefined);
      this.audioContext = null;
    }

    return {
      blob,
      mimeType: this.mimeType,
      durationSeconds,
      telemetry: this.computeTelemetry(transcript, durationSeconds),
    };
  }

  private computeTelemetry(
    transcript: string,
    durationSeconds: number
  ): VoiceAcousticTelemetry {
    const words = transcript.trim().split(/\s+/).filter(Boolean);
    const wpm = Math.round((words.length / Math.max(1, durationSeconds)) * 60);
    const fillerMatches =
      transcript
        .toLowerCase()
        .match(/\b(um+|uh+|like|basically|actually|you know|sort of|kind of|literally|i mean)\b/g) ??
      [];

    if (this.frames.length < 3) {
      return {
        durationSeconds,
        wordCount: words.length,
        wordsPerMinute: wpm,
        fillerCount: fillerMatches.length,
        fillerWordsFound: Array.from(new Set(fillerMatches)),
        pauseCount: 0,
        avgPauseMs: 0,
        longestPauseMs: 0,
        rmsMeanDb: null,
        rmsStdDevDb: null,
        pitchMeanHz: null,
        pitchRangeHz: null,
        voicedFrameRatio: null,
        measurementSource: "transcript-only",
      };
    }

    const voicedFrames = this.frames.filter((f) => f.isVoiced);
    const voicedDbValues = voicedFrames.map((f) => f.rmsDb);
    const rmsMeanDb =
      voicedDbValues.length > 0
        ? Math.round(
            (voicedDbValues.reduce((a, b) => a + b, 0) / voicedDbValues.length) * 10
          ) / 10
        : null;
    const rmsStdDevDb =
      rmsMeanDb !== null && voicedDbValues.length > 1
        ? Math.round(
            Math.sqrt(
              voicedDbValues.reduce((s, v) => s + (v - rmsMeanDb) ** 2, 0) /
                voicedDbValues.length
            ) * 10
          ) / 10
        : null;

    const pitchValues = voicedFrames
      .map((f) => f.pitchHz)
      .filter((p): p is number => p !== null);
    const pitchMeanHz =
      pitchValues.length > 0
        ? Math.round(pitchValues.reduce((a, b) => a + b, 0) / pitchValues.length)
        : null;
    const pitchRangeHz =
      pitchValues.length >= 2
        ? Math.max(...pitchValues) - Math.min(...pitchValues)
        : null;

    // Detect silent pause spans (>= 350ms contiguous unvoiced frames inside speech)
    const pauseDurations: number[] = [];
    let silenceStartMs: number | null = null;
    let sawFirstVoice = false;

    for (const frame of this.frames) {
      if (frame.isVoiced) {
        sawFirstVoice = true;
        if (silenceStartMs !== null) {
          const gap = frame.tsMs - silenceStartMs;
          if (gap >= 350) pauseDurations.push(gap);
          silenceStartMs = null;
        }
      } else if (sawFirstVoice && silenceStartMs === null) {
        silenceStartMs = frame.tsMs;
      }
    }

    const avgPauseMs =
      pauseDurations.length > 0
        ? Math.round(
            pauseDurations.reduce((a, b) => a + b, 0) / pauseDurations.length
          )
        : 0;
    const longestPauseMs =
      pauseDurations.length > 0 ? Math.max(...pauseDurations) : 0;

    return {
      durationSeconds,
      wordCount: words.length,
      wordsPerMinute: wpm,
      fillerCount: fillerMatches.length,
      fillerWordsFound: Array.from(new Set(fillerMatches)),
      pauseCount: pauseDurations.length,
      avgPauseMs,
      longestPauseMs,
      rmsMeanDb,
      rmsStdDevDb,
      pitchMeanHz,
      pitchRangeHz,
      voicedFrameRatio:
        Math.round((voicedFrames.length / this.frames.length) * 100) / 100,
      measurementSource: "web-audio+transcript",
    };
  }
}

export class MicAccessError extends Error {
  readonly state: "denied" | "unavailable";
  constructor(message: string, state: "denied" | "unavailable") {
    super(message);
    this.state = state;
  }
}
