"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  FileText,
  Keyboard,
  Mic,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { MicVAD } from "@ricky0123/vad-web";
import { SAMPLE_VOICE_COMMANDS } from "@/data/seed";
import { useKiranaStore } from "@/lib/store";
import { VoiceCommandPayload } from "@/lib/types";
import {
  computeRmsEnergy,
  extractVoiceprint,
  matchAuthorizedSpeaker,
  resampleTo16k,
} from "@/lib/voiceprint";
import { CameraCapture } from "./CameraCapture";

const ttsAudioCache = new Map<string, string>();

function playAckChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
    setTimeout(() => ctx.close().catch(() => {}), 150);
  } catch {
    // Ignore audio context restriction
  }
}

export async function speakIndianReply(
  text: string,
  muted: boolean,
  languageCode: string = "hi-IN"
): Promise<void> {
  if (muted || !text.trim()) return;
  playAckChime();
  const cacheKey = `${languageCode}:${text.trim()}`;

  const playDataUrl = (dataUrl: string) =>
    new Promise<void>((resolve) => {
      const audio = new Audio(dataUrl);
      const timer = setTimeout(resolve, 15000);
      audio.onended = () => {
        clearTimeout(timer);
        resolve();
      };
      audio.onerror = () => {
        clearTimeout(timer);
        resolve();
      };
      audio.play().catch(() => {
        clearTimeout(timer);
        resolve();
      });
    });

  const cached = ttsAudioCache.get(cacheKey);
  if (cached) {
    await playDataUrl(cached);
    return;
  }

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, languageCode }),
    });
    const data = (await res.json()) as {
      audioBase64?: string;
      mimeType?: string;
      fallback?: boolean;
    };
    if (data.audioBase64) {
      const mime = data.mimeType || "audio/mpeg";
      const dataUrl = `data:${mime};base64,${data.audioBase64}`;
      if (ttsAudioCache.size < 60) {
        ttsAudioCache.set(cacheKey, dataUrl);
      }
      await playDataUrl(dataUrl);
      return;
    }
  } catch {
    // Fall through to browser speechSynthesis
  }

  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    await new Promise<void>((resolve) => {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = languageCode;
      utter.rate = 1.02;
      const timer = setTimeout(resolve, 12000);
      utter.onend = () => {
        clearTimeout(timer);
        resolve();
      };
      utter.onerror = () => {
        clearTimeout(timer);
        resolve();
      };
      window.speechSynthesis.speak(utter);
    });
  }
}

const SAMPLE_BATCH_NOTE = `Ramesh ke khate mein 2 kilo chini likh do
Lakshmi Garu paid 500 via UPI
Galla se 150 rupaye chai ke nikale`;

const WAKE_WORDS = ["khata", "munshi", "kirana", "खाता", "मुंशी", "కిరాణా", "ఖాతా"];

export function VoiceBar() {
  const applyVoiceCommand = useKiranaStore((s) => s.applyVoiceCommand);
  const language = useKiranaStore((s) => s.language);
  const customers = useKiranaStore((s) => s.customers);
  const inventory = useKiranaStore((s) => s.inventory);
  const voiceProfiles = useKiranaStore((s) => s.voiceProfiles);
  const voiceGuardEnabled = useKiranaStore((s) => s.voiceGuardEnabled);
  const wakeWordEnabled = useKiranaStore((s) => s.wakeWordEnabled);
  const addVoiceProfile = useKiranaStore((s) => s.addVoiceProfile);
  const removeVoiceProfile = useKiranaStore((s) => s.removeVoiceProfile);
  const setVoiceGuardEnabled = useKiranaStore((s) => s.setVoiceGuardEnabled);
  const setWakeWordEnabled = useKiranaStore((s) => s.setWakeWordEnabled);
  const clearPendingUiAction = useKiranaStore((s) => s.clearPendingUiAction);
  const conversationHistory = useKiranaStore((s) => s.conversationHistory);
  const addConversationTurn = useKiranaStore((s) => s.addConversationTurn);

  function buildStoreContext() {
    const custNames = customers.map((c) => c.name).join(", ");
    const itemList = inventory
      .map((i) => `${i.canonicalName} (${i.aliases.slice(0, 4).join("/")})`)
      .join("; ");
    return `Customers: ${custNames}\nItems: ${itemList}`;
  }

  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [vadEnabled, setVadEnabled] = useState(false);
  const [vadSpeaking, setVadSpeaking] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollName, setEnrollName] = useState("Owner");
  const [enrollRole, setEnrollRole] = useState<"Owner" | "Worker">("Owner");
  const [transcript, setTranscript] = useState("");
  const [asrEngine, setAsrEngine] = useState<"sarvam" | "groq" | "text" | null>(null);
  const [speakerBadge, setSpeakerBadge] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"single" | "batch" | "bill" | "guard">("single");
  const [textInput, setTextInput] = useState("");
  const [batchInput, setBatchInput] = useState("");
  const [billNote, setBillNote] = useState("");
  const [billFile, setBillFile] = useState<File | null>(null);
  const [muted, setMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [levels, setLevels] = useState<number[]>([20, 35, 50, 35, 20]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const vadRef = useRef<MicVAD | null>(null);
  const vadActiveRef = useRef(false);
  const vadBusyRef = useRef(false);
  const languageRef = useRef(language);
  const mutedRef = useRef(muted);
  const buildStoreContextRef = useRef(buildStoreContext);
  const voiceProfilesRef = useRef(voiceProfiles);
  const voiceGuardRef = useRef(voiceGuardEnabled);
  const wakeWordRef = useRef(wakeWordEnabled);
  const conversationHistoryRef = useRef(conversationHistory);

  useEffect(() => {
    languageRef.current = language;
    mutedRef.current = muted;
    buildStoreContextRef.current = buildStoreContext;
    voiceProfilesRef.current = voiceProfiles;
    voiceGuardRef.current = voiceGuardEnabled;
    wakeWordRef.current = wakeWordEnabled;
    conversationHistoryRef.current = conversationHistory;
  });

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioCtxRef.current?.close().catch(() => {});
      vadRef.current?.destroy().catch(() => {});
    };
  }, []);

  async function handleCommandResponse(
    data: {
      transcript?: string;
      asrEngine?: "sarvam" | "groq" | "text";
      parsed?: VoiceCommandPayload;
      error?: string;
    },
    options?: { fromVad?: boolean; matchedSpeaker?: string }
  ) {
    if (data.error || !data.parsed) {
      setErrorMsg(data.error || "Could not process command");
      return;
    }

    const rawText = data.transcript || "";
    if (options?.fromVad && wakeWordRef.current) {
      const lower = rawText.toLowerCase();
      const hasWake = WAKE_WORDS.some((w) => lower.includes(w));
      if (!hasWake) {
        setErrorMsg(`Ignored (no wake word "Khata/Munshi"): "${rawText.slice(0, 40)}"`);
        return;
      }
    }

    // Silently ignore background customer chatter classified as UNKNOWN
    if (data.parsed.intent === "UNKNOWN" && !data.parsed.needsClarification) {
      if (options?.fromVad) {
        setErrorMsg(`Ignored background chatter: "${rawText.slice(0, 40)}"`);
        return;
      }
    }

    if (data.transcript) setTranscript(data.transcript);
    if (data.asrEngine) setAsrEngine(data.asrEngine);
    setSpeakerBadge(options?.matchedSpeaker || null);

    const result = applyVoiceCommand(data.parsed);

    // Save conversation turn to context buffer
    if (data.transcript) {
      addConversationTurn({ role: "user", content: data.transcript });
    }
    if (result.spokenReply) {
      addConversationTurn({ role: "assistant", content: result.spokenReply });
    }

    if (data.parsed.intent === "NAVIGATE_ACTION") {
      const act = data.parsed.navigationAction;
      if (act === "bill_scan" || act === "wispr_batch" || act === "voice_guard") {
        setShowDrawer(true);
        setDrawerTab(
          act === "bill_scan" ? "bill" : act === "wispr_batch" ? "batch" : "guard"
        );
        clearPendingUiAction();
      }
    }
    await speakIndianReply(result.spokenReply, mutedRef.current, languageRef.current);
  }

  async function sendAudioFile(
    file: File,
    options?: { fromVad?: boolean; matchedSpeaker?: string }
  ) {
    setProcessing(true);
    setErrorMsg("");
    try {
      const form = new FormData();
      form.append("audio", file);
      form.append("language", languageRef.current);
      form.append("context", buildStoreContextRef.current());
      form.append("history", JSON.stringify(conversationHistoryRef.current.slice(-6)));
      const res = await fetch("/api/voice-command", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      await handleCommandResponse(data, options);
    } catch {
      setErrorMsg("Voice upload failed. Try the Type/Batch drawer.");
    } finally {
      setProcessing(false);
    }
  }

  async function toggleVad() {
    if (vadEnabled) {
      vadActiveRef.current = false;
      setVadEnabled(false);
      setVadSpeaking(false);
      await vadRef.current?.destroy().catch(() => {});
      vadRef.current = null;
      return;
    }

    if (recording || processing) return;
    setErrorMsg("");
    try {
      const { MicVAD: MicVADClass, utils } = await import("@ricky0123/vad-web");
      vadActiveRef.current = true;
      setVadEnabled(true);

      const vad = await MicVADClass.new({
        baseAssetPath: "/vad/",
        onnxWASMBasePath: "/vad/",
        model: "v5",
        positiveSpeechThreshold: 0.55,
        negativeSpeechThreshold: 0.35,
        redemptionMs: 600,
        minSpeechMs: 250,
        onSpeechStart: () => {
          setVadSpeaking(true);
        },
        onVADMisfire: () => {
          setVadSpeaking(false);
        },
        onSpeechEnd: async (audio: Float32Array) => {
          setVadSpeaking(false);
          if (vadBusyRef.current || !vadActiveRef.current) return;

          // Layer 1: Near-field loudness gate to reject very faint murmurs
          const rms = computeRmsEnergy(audio);
          if (rms < 0.006) {
            setErrorMsg("Too quiet — speak a little closer to mic");
            return;
          }

          // Layer 2: Authorized speaker voiceprint verification
          let matchedSpeaker: string | undefined;
          if (voiceGuardRef.current && voiceProfilesRef.current.length > 0) {
            const match = matchAuthorizedSpeaker(audio, voiceProfilesRef.current, 0.85);
            if (!match.matched) {
              setErrorMsg(
                `Ignored unauthorized voice (${Math.round(match.score * 100)}% match)`
              );
              return;
            }
            matchedSpeaker = match.speakerName;
          }

          vadBusyRef.current = true;
          try {
            await vadRef.current?.pause().catch(() => {});
            const wavBuffer = utils.encodeWAV(audio);
            const wavFile = new File([wavBuffer], "vad-speech.wav", {
              type: "audio/wav",
            });
            await sendAudioFile(wavFile, { fromVad: true, matchedSpeaker });
          } finally {
            vadBusyRef.current = false;
            if (vadActiveRef.current) {
              await vadRef.current?.start().catch(() => {});
            }
          }
        },
      });

      if (!vadActiveRef.current) {
        await vad.destroy().catch(() => {});
        return;
      }

      vadRef.current = vad;
      await vad.start();
    } catch {
      vadActiveRef.current = false;
      setVadEnabled(false);
      setVadSpeaking(false);
      setErrorMsg("Auto-VAD mic unavailable. Use Tap to Speak or Type/Batch.");
    }
  }

  async function enrollVoiceSample() {
    if (enrolling || recording || processing) return;
    if (vadEnabled) await toggleVad();
    setEnrolling(true);
    setErrorMsg("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const chunks: Float32Array[] = [];

      processor.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(input));
      };

      source.connect(processor);
      processor.connect(ctx.destination);

      await new Promise((r) => setTimeout(r, 3800));

      processor.disconnect();
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      const sampleRate = ctx.sampleRate;
      await ctx.close().catch(() => {});

      const totalLen = chunks.reduce((s, c) => s + c.length, 0);
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }

      const pcm16k = resampleTo16k(merged, sampleRate);
      if (computeRmsEnergy(pcm16k) < 0.01) {
        setErrorMsg("Voice sample too quiet — speak clearly for 4 seconds.");
        return;
      }

      const embedding = extractVoiceprint(pcm16k, 16000);
      addVoiceProfile({
        id: crypto.randomUUID(),
        name: enrollName.trim() || enrollRole,
        role: enrollRole,
        embedding,
        createdAt: new Date().toISOString(),
      });
      setVoiceGuardEnabled(true);
      setTranscript(`Enrolled ${enrollName.trim() || enrollRole} (${enrollRole})`);
    } catch {
      setErrorMsg("Could not record voice sample. Check mic permissions.");
    } finally {
      setEnrolling(false);
    }
  }

  async function sendTextCommand(text: string) {
    const clean = text.trim();
    if (!clean || processing) return;
    setProcessing(true);
    setErrorMsg("");
    setTranscript(clean);
    setAsrEngine("text");
    setSpeakerBadge(null);
    try {
      const res = await fetch("/api/voice-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: clean,
          language,
          context: buildStoreContext(),
          history: conversationHistory.slice(-6),
        }),
      });
      const data = await res.json();
      await handleCommandResponse(data);
      setTextInput("");
      setShowDrawer(false);
    } catch {
      setErrorMsg("Network error while processing command.");
    } finally {
      setProcessing(false);
    }
  }

  async function handleBillScan(e: React.FormEvent) {
    e.preventDefault();
    if (!billFile || processing) return;
    setProcessing(true);
    setErrorMsg("");
    try {
      const form = new FormData();
      form.append("image", billFile);
      form.append("note", billNote);
      form.append("language", language);
      const res = await fetch("/api/bill-scan", { method: "POST", body: form });
      const data = (await res.json()) as {
        bill?: {
          supplierName?: string;
          items?: VoiceCommandPayload["items"];
          spokenReply?: string;
        };
        error?: string;
      };
      if (data.error || !data.bill?.items?.length) {
        setErrorMsg(data.error || "Could not read items from bill photo.");
        return;
      }
      const resAction = applyVoiceCommand({
        intent: "PURCHASE_STOCK",
        confidence: 0.95,
        needsClarification: false,
        supplierName: data.bill.supplierName,
        items: data.bill.items,
        spokenReply:
          data.bill.spokenReply ||
          `${data.bill.items.length} items bill se stock mein add ho gaye.`,
      });
      setBillFile(null);
      setBillNote("");
      setShowDrawer(false);
      await speakIndianReply(resAction.spokenReply, muted, language);
    } catch {
      setErrorMsg("Bill scan failed.");
    } finally {
      setProcessing(false);
    }
  }

  async function sendBatchNote(text: string) {
    const clean = text.trim();
    if (!clean || processing) return;
    setProcessing(true);
    setErrorMsg("");
    setTranscript(`Batch note (${clean.split("\n").filter(Boolean).length} lines)`);
    setAsrEngine("text");
    setSpeakerBadge(null);
    try {
      const res = await fetch("/api/voice-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: clean,
          language,
          context: buildStoreContext(),
          history: conversationHistory.slice(-6),
        }),
      });
      const data = (await res.json()) as {
        commands?: VoiceCommandPayload[];
        summaryReply?: string;
        error?: string;
      };
      if (data.error || !data.commands) {
        setErrorMsg(data.error || "Could not parse batch note");
        return;
      }
      for (const cmd of data.commands) {
        applyVoiceCommand(cmd);
      }
      setBatchInput("");
      setShowDrawer(false);
      if (data.summaryReply) {
        await speakIndianReply(data.summaryReply, mutedRef.current, languageRef.current);
      }
    } catch {
      setErrorMsg("Network error while processing batch note.");
    } finally {
      setProcessing(false);
    }
  }

  async function startRecording() {
    if (processing || recording) return;
    if (vadEnabled) {
      await toggleVad();
    }
    setErrorMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);

      const updateLevels = () => {
        analyser.getByteFrequencyData(buf);
        const bars = [1, 2, 3, 4, 5].map((i) =>
          Math.max(18, Math.min(100, Math.round((buf[i] / 255) * 100)))
        );
        setLevels(bars);
        rafRef.current = requestAnimationFrame(updateLevels);
      };
      updateLevels();

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        audioCtx.close().catch(() => {});
        setLevels([20, 35, 50, 35, 20]);

        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 400) {
          setErrorMsg("Recording too short — hold/speak for at least 1 second.");
          return;
        }

        const ext = mimeType.includes("mp4") ? "mp4" : "webm";
        await sendAudioFile(new File([blob], `voice.${ext}`, { type: mimeType }));
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setRecording(true);
    } catch {
      setErrorMsg("Mic blocked or unavailable. Use Type / Sample commands.");
      setShowDrawer(true);
    }
  }

  function stopRecording() {
    if (!recording || !mediaRecorderRef.current) return;
    mediaRecorderRef.current.stop();
    setRecording(false);
  }

  return (
    <div className="fixed bottom-0 inset-x-0 lg:pl-64 z-40 pointer-events-none">
      <div className="max-w-xl mx-auto px-3 pb-3 pointer-events-auto">
        {showDrawer && (
          <div className="mb-2 rounded-2xl bg-white border border-slate-200 shadow-xl p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setDrawerTab("single")}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 whitespace-nowrap transition ${
                    drawerTab === "single"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  Quick
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("batch")}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 whitespace-nowrap transition ${
                    drawerTab === "batch"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-600" />
                  Wispr Batch
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("bill")}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 whitespace-nowrap transition ${
                    drawerTab === "bill"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-600" />
                  Bill Scan
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("guard")}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 whitespace-nowrap transition ${
                    drawerTab === "guard"
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Voice Guard
                  {voiceGuardEnabled && voiceProfiles.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowDrawer(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 shrink-0"
                aria-label="Close command drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {drawerTab === "single" && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_VOICE_COMMANDS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      disabled={processing}
                      onClick={() => sendTextCommand(sample.text)}
                      className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100 active:scale-[0.99] transition disabled:opacity-50"
                    >
                      <span className="font-semibold block">{sample.label}</span>
                      <span className="text-emerald-700 line-clamp-1">{sample.text}</span>
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendTextCommand(textInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder='e.g. "Ramesh ke khate mein 2 kilo chini likh do"'
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={processing || !textInput.trim()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold flex items-center gap-1 disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}

            {drawerTab === "batch" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Dictate with Wispr Flow or paste a multi-line note:</span>
                  <button
                    type="button"
                    onClick={() => setBatchInput(SAMPLE_BATCH_NOTE)}
                    className="text-emerald-700 font-semibold hover:underline"
                  >
                    Load sample
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={batchInput}
                  onChange={(e) => setBatchInput(e.target.value)}
                  placeholder="Dictate multiple sales, udhaar, or expenses — one per line..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  disabled={processing || !batchInput.trim()}
                  onClick={() => sendBatchNote(batchInput)}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-40 transition"
                >
                  {processing ? "Logging entries..." : "Log All Entries"}
                </button>
              </div>
            )}

            {drawerTab === "bill" && (
              <form onSubmit={handleBillScan} className="space-y-2.5">
                <p className="text-xs text-slate-600">
                  Snap a photo with your camera or upload a wholesale *parchi*—Nova Vision extracts all items, cost &amp; MRP into stock.
                </p>
                <CameraCapture onCapture={(file) => setBillFile(file)} />
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-700 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-800 file:font-semibold"
                />
                <input
                  type="text"
                  value={billNote}
                  onChange={(e) => setBillNote(e.target.value)}
                  placeholder='Optional note (e.g. "Gupta Traders ka bill")'
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  disabled={processing || !billFile}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-40 transition"
                >
                  {processing ? "Scanning bill..." : "Scan & Add to Stock"}
                </button>
              </form>
            )}

            {drawerTab === "guard" && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <p className="font-semibold text-slate-800">Authorized Voices Only</p>
                    <p className="text-slate-500">
                      Auto-VAD ignores customer chatter that doesn&apos;t match enrolled voices.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={voiceGuardEnabled}
                    onChange={(e) => setVoiceGuardEnabled(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                    aria-label="Enable authorized voices only"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <div>
                    <p className="font-semibold text-slate-800">
                      Wake-Word (&ldquo;Khata&rdquo; / &ldquo;Munshi&rdquo;)
                    </p>
                    <p className="text-slate-500">
                      In Auto-VAD mode, require wake word before logging commands.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={wakeWordEnabled}
                    onChange={(e) => setWakeWordEnabled(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                    aria-label="Require wake word in Auto-VAD"
                  />
                </div>

                <div className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={enrollName}
                    onChange={(e) => setEnrollName(e.target.value)}
                    placeholder="Name (e.g. Owner)"
                    className="flex-1 rounded-xl border border-slate-300 px-2.5 py-1.5 text-slate-900"
                  />
                  <select
                    value={enrollRole}
                    onChange={(e) => setEnrollRole(e.target.value as "Owner" | "Worker")}
                    className="rounded-xl border border-slate-300 px-2 py-1.5 text-slate-900 bg-white"
                  >
                    <option value="Owner">Owner</option>
                    <option value="Worker">Worker</option>
                  </select>
                  <button
                    type="button"
                    disabled={enrolling || recording || processing}
                    onClick={enrollVoiceSample}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1 disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {enrolling ? "Speak 4s..." : "Enroll"}
                  </button>
                </div>

                {voiceProfiles.length > 0 && (
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {voiceProfiles.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950"
                      >
                        <span>
                          <strong>{p.name}</strong> · {p.role}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeVoiceProfile(p.id)}
                          className="text-rose-600 hover:text-rose-800 p-0.5"
                          aria-label={`Remove ${p.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {(transcript || errorMsg) && (
          <div className="mb-2 px-3 py-1.5 rounded-xl bg-slate-900/90 text-white text-xs flex items-center justify-between gap-2 backdrop-blur">
            <span className="truncate flex items-center gap-1.5">
              {errorMsg ? (
                <span className="text-amber-300">{errorMsg}</span>
              ) : (
                <>
                  <span className="text-emerald-400 font-semibold">Heard:</span>
                  {asrEngine && asrEngine !== "text" && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] uppercase tracking-wide text-slate-300">
                      {asrEngine}
                    </span>
                  )}
                  {speakerBadge && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-900 text-[10px] text-emerald-200">
                      {speakerBadge}
                    </span>
                  )}
                  <span className="truncate">{transcript}</span>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setTranscript("");
                setAsrEngine(null);
                setSpeakerBadge(null);
                setErrorMsg("");
              }}
              className="text-slate-400 hover:text-white shrink-0"
              aria-label="Clear transcript"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-white/10 text-white px-3 py-2.5 shadow-[0_12px_36px_rgba(2,6,23,0.45)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowDrawer((v) => !v)}
              className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white hover:bg-white/5 px-2.5 py-1.5 rounded-xl transition cursor-pointer"
            >
              <Keyboard className="w-5 h-5" />
              <span className="text-[11px] font-medium">Tools</span>
            </button>

            <button
              type="button"
              onClick={toggleVad}
              disabled={processing || recording || enrolling}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl transition ${
                vadEnabled
                  ? vadSpeaking
                    ? "text-emerald-400 bg-emerald-950/60"
                    : "text-emerald-300 bg-slate-800"
                  : "text-slate-300 hover:text-white"
              } disabled:opacity-40`}
              aria-label={vadEnabled ? "Disable Auto-VAD" : "Enable Auto-VAD"}
            >
              <Radio className={`w-5 h-5 ${vadSpeaking ? "animate-pulse" : ""}`} />
              <span className="text-[11px] font-medium">
                {vadEnabled ? (vadSpeaking ? "Listening" : "Auto On") : "Auto VAD"}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {recording && (
              <div className="flex items-center gap-1 h-8" aria-hidden="true">
                {levels.map((h, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.max(20, h)}%` }}
                    className="w-1 bg-emerald-400 rounded-full transition-all duration-75"
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={recording ? stopRecording : startRecording}
              disabled={processing || enrolling}
              aria-label={recording ? "Stop recording" : "Start voice command"}
              className={`h-[68px] w-[68px] -my-4 rounded-full flex items-center justify-center border-4 border-slate-950 transition active:scale-95 cursor-pointer ${
                recording
                  ? "bg-rose-500 hover:bg-rose-600 animate-pulse shadow-[0_0_24px_rgba(244,63,94,0.65)]"
                  : processing
                    ? "bg-amber-500 cursor-wait shadow-[0_0_20px_rgba(245,158,11,0.5)]"
                    : "bg-emerald-500 hover:bg-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.45)]"
              }`}
            >
              {recording ? (
                <Square className="w-6 h-6 text-white fill-white" />
              ) : (
                <Mic className="w-7 h-7 text-slate-950" />
              )}
            </button>

            <span className="text-xs font-semibold text-slate-200 min-w-[70px]">
              {processing
                ? "Samajh raha..."
                : recording
                  ? "Tap to Stop"
                  : vadEnabled
                    ? vadSpeaking
                      ? "Bol rahe..."
                      : "Hands-Free"
                    : "Tap to Speak"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="flex flex-col items-center gap-0.5 text-slate-300 hover:text-white px-2 py-1 rounded-xl"
            aria-label={muted ? "Unmute voice reply" : "Mute voice reply"}
          >
            {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5" />}
            <span className="text-[11px] font-medium">{muted ? "Muted" : "Voice On"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
