"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Apple,
  ArrowRight,
  FileCheck2,
  FileText,
  FlaskConical,
  Languages,
  LogOut,
  Mic,
  Phone,
  Pill,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Stethoscope,
  Upload,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import DietCareView, { DietCareData } from "@/components/DietCareView";
import HandoffResult from "@/components/HandoffResult";
import MedicineReminders from "@/components/MedicineReminders";
import WhatsAppLogin from "@/components/WhatsAppLogin";
import { SAMPLE_CASES, SampleCase } from "@/lib/samples";
import type { HandoffResult as HandoffData } from "@/lib/schema";

type ActiveTab = "intake" | "handoff" | "reminders" | "diet" | "samples";

const MAX_SECONDS = 60;

function toFriendlyError(raw: string, lang: "en" | "hi"): string {
  const lower = raw.toLowerCase();
  if (
    lower.includes("api_key") ||
    lower.includes("not configured") ||
    lower.includes("api key not valid")
  ) {
    return lang === "hi"
      ? "API Key नहीं मिली या अमान्य है। .env.local चेक करके npm run dev रीस्टार्ट करें।"
      : "GEMINI_API_KEY missing or invalid. Check .env.local and restart npm run dev.";
  }
  if (lower.includes("413") || lower.includes("4 mb") || lower.includes("exceed")) {
    return lang === "hi"
      ? "फ़ाइल या आवाज़ थोड़ी बड़ी है। कृपया छोटी रिकॉर्डिंग या छोटी फोटो चुनें।"
      : "Audio or report file is too large (over 4 MB). Please use a shorter recording or smaller file.";
  }
  if (
    lower.includes("too short") ||
    lower.includes("corrupted") ||
    lower.includes("malformed") ||
    lower.includes("unable to process input") ||
    lower.includes("empty") ||
    lower.includes("json") ||
    lower.includes("schema")
  ) {
    return lang === "hi"
      ? "आवाज़ बहुत छोटी या साफ़ नहीं थी, कृपया कम से कम 2–3 सेकंड साफ़ बोलें।"
      : "Audio was too short or unclear. Please speak clearly for at least 2–3 seconds.";
  }
  if (
    lower.includes("429") ||
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("quota")
  ) {
    return lang === "hi"
      ? "सर्वर अभी व्यस्त है, कृपया 5 सेकंड बाद दोबारा प्रयास करें।"
      : "Server is busy right now. Please try again in 5 seconds.";
  }
  return lang === "hi"
    ? `कुछ गड़बड़ हुई, कृपया दोबारा प्रयास करें। (${raw})`
    : `Something went wrong, please try again. (${raw})`;
}

export default function HomePage() {
  const [lang, setLang] = useState<"hi" | "en">("en");
  const [loggedInPhone, setLoggedInPhone] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("intake");

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  // Reports & optional notes
  const [reportFiles, setReportFiles] = useState<File[]>([]);
  const [textInput, setTextInput] = useState("");
  const [isReplyMode, setIsReplyMode] = useState(false);

  // API & Voice playback state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HandoffData | null>(null);
  const [scannedDiet, setScannedDiet] = useState<DietCareData | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [autoVoiceEnabled, setAutoVoiceEnabled] = useState(true);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);

  const stopAllSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsAiSpeaking(false);
  };

  const navigateTo = (tab: ActiveTab) => {
    stopAllSpeech();
    setActiveTab(tab);
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const audioUrl = useMemo(
    () => (audioBlob ? URL.createObjectURL(audioBlob) : null),
    [audioBlob]
  );

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    stopAllSpeech();
    setMicError(null);
    setError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        lang === "hi"
          ? "इस ब्राउज़र में माइक उपलब्ध नहीं है। दाईं तरफ Demo Sample बटन का उपयोग करें।"
          : "Microphone is not supported in this browser. Use a Demo Sample on the right."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "audio/mp4";
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setAudioBlob(blob);
        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start(250);
      setIsRecording(true);
      setSeconds(0);

      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev + 1 >= MAX_SECONDS) {
            stopRecording();
            return MAX_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setMicError(
        lang === "hi"
          ? "माइक की अनुमति नहीं मिली। कृपया माइक चालू करें या Demo Sample चुनें।"
          : "Microphone permission denied. Please allow mic access or try a Demo Sample."
      );
    }
  };

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  const submitIntake = async (opts?: { overrideText?: string }) => {
    const finalText = (opts?.overrideText ?? textInput).trim();
    if (!audioBlob && !finalText && reportFiles.length === 0) {
      setError(
        lang === "hi"
          ? "कृपया पहले बोलें या कोई पुरानी रिपोर्ट चुनें।"
          : "Please record your voice or attach a past report first."
      );
      return;
    }

    setIsLoading(true);
    setError(null);
    setActiveTab("handoff");

    try {
      const formData = new FormData();
      if (finalText) formData.append("text", finalText);
      if (audioBlob) formData.append("audio", audioBlob, "patient-intake.webm");
      for (const file of reportFiles) {
        formData.append("reports", file);
      }
      if (isReplyMode && result) {
        formData.append("previousContext", JSON.stringify(result));
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        controller.abort(new Error("Request timed out after 45 seconds"));
      }, 45000);

      const res = await fetch("/api/handoff", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || "Request failed");
      }

      setResult(payload.data);
      setModelUsed(payload.modelUsed || null);
      setIsReplyMode(false);
      setAudioBlob(null);
      setTextInput("");
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : "Server error";
      setError(toFriendlyError(rawMsg, lang));
      setActiveTab("intake");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSampleRun = (sample: SampleCase) => {
    setAudioBlob(null);
    setIsReplyMode(false);
    setTextInput(sample.transcript);
    submitIntake({ overrideText: sample.transcript });
  };

  const handleAddVoiceReply = () => {
    setIsReplyMode(true);
    setAudioBlob(null);
    setTextInput("");
    setSeconds(0);
    setError(null);
    setActiveTab("intake");
  };

  const handleReset = () => {
    stopAllSpeech();
    setAudioBlob(null);
    setSeconds(0);
    setReportFiles([]);
    setTextInput("");
    setIsReplyMode(false);
    setResult(null);
    setScannedDiet(null);
    setModelUsed(null);
    setError(null);
    setMicError(null);
    setActiveTab("intake");
  };

  const handleReportSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setReportFiles((prev) => [...prev, ...files].slice(0, 3));
      setError(null);
    }
  };

  const navItems: {
    id: ActiveTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: boolean;
  }[] = [
    {
      id: "intake",
      label: lang === "hi" ? "Live Voice Intake" : "Live Voice Intake",
      mobileLabel: lang === "hi" ? "Intake" : "Intake",
      icon: Mic,
    },
    {
      id: "handoff",
      label: lang === "hi" ? "Doctor Handoff" : "Doctor Handoff",
      mobileLabel: lang === "hi" ? "Handoff" : "Handoff",
      icon: Stethoscope,
      badge: Boolean(result) || isLoading,
    },
    {
      id: "reminders",
      label: lang === "hi" ? "दवाई रिमाइंडर" : "Medicine Reminders",
      mobileLabel: lang === "hi" ? "दवाई" : "Meds",
      icon: Pill,
    },
    {
      id: "diet",
      label: lang === "hi" ? "खानपान व परहेज़" : "Diet & Care Guide",
      mobileLabel: lang === "hi" ? "खानपान" : "Diet",
      icon: Apple,
      badge: Boolean(scannedDiet || result?.diet_and_care),
    },
    {
      id: "samples",
      label: lang === "hi" ? "Sample OPD केस" : "Sample OPD Cases",
      mobileLabel: lang === "hi" ? "Samples" : "Samples",
      icon: FlaskConical,
    },
  ];

  const mobileNavItems = navItems.slice(0, 4);

  if (!loggedInPhone) {
    return (
      <WhatsAppLogin
        lang={lang}
        onLangChange={setLang}
        onLoginSuccess={(phone) => setLoggedInPhone(phone)}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/40 to-teal-50/40 text-slate-900">
      {/* DESKTOP LEFT SIDEBAR (Midnight Indigo Clinical Theme) */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900 text-slate-100 shadow-2xl print:hidden">
        <div className="flex h-16 items-center gap-3 border-b border-indigo-900/60 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-teal-500 to-emerald-500 text-white shadow-md">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[15px] font-bold tracking-tight text-white">
                SwasthyaBridge
              </span>
              <span className="shrink-0 rounded-full bg-indigo-500/25 px-2 py-0.5 text-[10px] font-bold text-indigo-200 border border-indigo-400/30">
                AI
              </span>
            </div>
            <p className="truncate text-[11px] text-indigo-300/80">
              Personal Doctor Companion
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? "bg-gradient-to-r from-indigo-600 via-teal-600 to-emerald-600 text-white shadow-md"
                    : "text-slate-300 hover:bg-indigo-900/50 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-white" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </span>
                {item.badge && (
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isActive
                        ? "bg-white ring-2 ring-white/40"
                        : "bg-emerald-400"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Language Switcher + Gemini Status */}
        <div className="space-y-3 border-t border-slate-800 p-4">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <Languages className="h-3.5 w-3.5 text-emerald-400" />
              {lang === "hi" ? "ऐप भाषा (Language)" : "App Language"}
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  lang === "hi"
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                हिंदी + Eng
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-lg py-1.5 text-xs font-bold transition ${
                  lang === "en"
                    ? "bg-teal-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-300">
            <span className="flex items-center gap-2 truncate">
              <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate font-semibold">{loggedInPhone}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                handleReset();
                setLoggedInPhone(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-rose-600 hover:text-white"
            >
              <LogOut className="h-3 w-3" />
              {lang === "hi" ? "बाहर" : "Logout"}
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL */}
      <div className="flex flex-1 flex-col md:pl-64 lg:pl-72">
        {/* STICKY TOP NAVBAR */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-indigo-100 bg-white/90 px-4 backdrop-blur sm:px-6 print:hidden">
          <div className="flex items-center gap-3">
            {/* Mobile Brand */}
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-teal-600 to-emerald-600 text-white md:hidden">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                  {navItems.find((n) => n.id === activeTab)?.label}
                </h1>
                <span className="hidden sm:inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
                  ASHA / Family Assisted Mode
                </span>
              </div>
              <p className="text-[11px] text-slate-500 md:hidden">
                SwasthyaBridge • Personal Doctor AI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Stop AI Voice Button */}
            {isAiSpeaking && (
              <button
                type="button"
                onClick={stopAllSpeech}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm animate-pulse hover:bg-rose-700"
              >
                <Square className="h-3 w-3 fill-current" />
                {lang === "hi" ? "AI रोकें" : "Stop AI"}
              </button>
            )}

            {/* Quick Sample Shortcut */}
            <button
              type="button"
              onClick={() => navigateTo("samples")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100"
            >
              <FlaskConical className="h-3.5 w-3.5 text-indigo-700" />
              {lang === "hi" ? "Sample डेमो" : "Sample Demo"}
            </button>

            {/* Mobile Language Switch */}
            <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold md:hidden">
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === "hi" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
                }`}
              >
                हिंदी
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === "en" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
                }`}
              >
                EN
              </button>
            </div>

            {result && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {lang === "hi" ? "नया मरीज़" : "New Patient"}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* SCROLLABLE MAIN WORKSPACE */}
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-12">
          {/* TAB 1: LIVE VOICE INTAKE + RICH SCROLLABLE SHOWCASE */}
          {activeTab === "intake" && (
            <>
              {/* Clarification Reply Banner */}
              {isReplyMode && result && (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-amber-950">
                        {lang === "hi"
                          ? "छूटी हुई जानकारी का जवाब बोलें:"
                          : "Speak your reply for missing details:"}
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs sm:text-sm text-amber-900">
                        {(result.clarification_questions_for_patient.length > 0
                          ? result.clarification_questions_for_patient
                          : result.doctor_handoff.missing_information
                        ).map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsReplyMode(false);
                        setActiveTab("handoff");
                      }}
                      className="rounded-lg px-2 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              {/* SECTION 1: HERO 2-COLUMN LIVE STUDIO */}
              <section className="grid gap-6 lg:grid-cols-12">
                {/* Left: Main Elder-Friendly Voice & Report Studio */}
                <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                      <Mic className="h-3.5 w-3.5" />
                      {lang === "hi" ? "Step 1: बोलें या रिपोर्ट जोड़ें" : "Step 1: Speak or Attach Report"}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {formatTime(seconds)} / 01:00
                    </span>
                  </div>

                  <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
                    {lang === "hi"
                      ? "मरीज़ की तकलीफ़ बोलकर बताएं"
                      : "Speak Patient Symptoms Clearly"}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {lang === "hi"
                      ? "हिंदी, Hinglish या English में आराम से बोलें—AI डॉक्टर के लिए साफ पर्ची बना देगा।"
                      : "Speak in Hindi, Hinglish, or English—AI prepares a structured brief for the doctor."}
                  </p>

                  {/* Giant Primary Mic Action */}
                  <div className="mt-6 space-y-3">
                    {!isRecording && !audioBlob && (
                      <button
                        type="button"
                        onClick={startRecording}
                        className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-teal-600 to-emerald-600 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:from-indigo-700 hover:via-teal-700 hover:to-emerald-700 active:scale-[0.99]"
                      >
                        <Mic className="h-7 w-7" />
                        बोलना शुरू करें (Tap to Speak)
                      </button>
                    )}

                    {isRecording && (
                      <div className="space-y-3">
                        <button
                          type="button"
                          onClick={stopRecording}
                          className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-rose-600 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-rose-700"
                        >
                          <span className="relative flex h-3.5 w-3.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                            <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-white" />
                          </span>
                          <Square className="h-5 w-5 fill-current" />
                          <span>बोलना बंद करें (Tap to Stop)</span>
                        </button>
                        {/* Live Animated Sound Bars */}
                        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 py-2.5">
                          {[12, 24, 18, 28, 16, 26, 14, 22, 16].map((h, i) => (
                            <span
                              key={i}
                              className="w-1.5 animate-pulse rounded-full bg-rose-500"
                              style={{ height: `${h}px`, animationDelay: `${i * 90}ms` }}
                            />
                          ))}
                          <span className="ml-2 text-xs font-semibold text-rose-800">
                            {lang === "hi" ? "आवाज़ सुनी जा रही है..." : "Listening..."}
                          </span>
                        </div>
                      </div>
                    )}

                    {audioBlob && !isRecording && (
                      <div className="space-y-3">
                        {audioUrl && (
                          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
                            <Volume2 className="h-5 w-5 shrink-0 text-emerald-700" />
                            <audio controls src={audioUrl} className="h-9 w-full" />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => submitIntake()}
                          className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-indigo-700 via-teal-700 to-emerald-700 px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:from-indigo-800 hover:via-teal-800 hover:to-emerald-800"
                        >
                          <Sparkles className="h-6 w-6" />
                          डॉक्टर के लिए पर्ची बनाएं (Create Handoff)
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setAudioBlob(null);
                            setSeconds(0);
                          }}
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                        >
                          <RotateCcw className="h-4 w-4" />
                          फिर से बोलें (Re-record)
                        </button>
                      </div>
                    )}
                  </div>

                  {micError && (
                    <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm font-medium text-amber-900">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                      <span>{micError}</span>
                    </div>
                  )}

                  {error && (
                    <div className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Past Report Upload (Photo / PDF) */}
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <label className="flex min-h-[50px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-500 hover:bg-teal-50/40">
                      <Upload className="h-4 w-4 text-teal-700" />
                      <span>पुराने पर्चे / रिपोर्ट की फोटो या PDF (Optional)</span>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp,application/pdf"
                        onChange={handleReportSelect}
                        className="hidden"
                      />
                    </label>

                    {reportFiles.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {reportFiles.map((file, idx) => (
                          <div
                            key={`${file.name}-${idx}`}
                            className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2 text-xs font-semibold text-slate-800"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <FileText className="h-4 w-4 shrink-0 text-teal-700" />
                              <span className="truncate">{file.name}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setReportFiles((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="rounded p-1 text-slate-500 hover:bg-white"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ))}

                        {!audioBlob && (
                          <button
                            type="button"
                            onClick={() => submitIntake()}
                            className="mt-2 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-teal-800"
                          >
                            <Sparkles className="h-5 w-5" />
                            डॉक्टर के लिए पर्ची बनाएं (Create Handoff)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right: Instant Demo Cases & Live Preview */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-800">
                        <FlaskConical className="h-4 w-4" />
                        Quick Demo Cases
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        1-Click Live AI
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {lang === "hi"
                        ? "बिना माइक के तुरंत लाइव Gemini टेस्ट करने के लिए किसी भी केस पर क्लिक करें:"
                        : "Click any realistic OPD case below to test the live Gemini pipeline instantly:"}
                    </p>

                    <div className="mt-4 space-y-2.5">
                      {SAMPLE_CASES.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => handleSampleRun(sample)}
                          className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-teal-400 hover:bg-teal-50/50"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 sm:text-sm">
                              {sample.label}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-teal-700">
                              {sample.languageTag}
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-slate-100">
                    <p className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                      <ShieldCheck className="h-4 w-4" />
                      {lang === "hi"
                        ? "100% Non-Diagnostic Safety"
                        : "100% Non-Diagnostic Safety"}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {lang === "hi"
                        ? "AI कभी बीमारी या दवाई नहीं बताता—यह सिर्फ मरीज़ की बात और छूटी हुई जानकारी डॉक्टर के लिए तैयार करता है।"
                        : "AI never diagnoses or prescribes—it structures patient symptoms, past reports, and missing questions for the doctor."}
                    </p>
                  </div>
                </div>
              </section>

              {/* SECTION 2: 4 CLINICAL HIGHLIGHT METRIC CARDS (Scrollable) */}
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    icon: Languages,
                    title: "Multiple Languages Supported",
                    desc: "Hindi • Hinglish • English & Regional",
                    color: "text-teal-700 bg-teal-50",
                  },
                  {
                    icon: FileCheck2,
                    title: lang === "hi" ? "Single-Pass Multimodal" : "Single-Pass Multimodal",
                    desc: "Voice + Photo + PDF Reports",
                    color: "text-emerald-700 bg-emerald-50",
                  },
                  {
                    icon: ShieldCheck,
                    title: lang === "hi" ? "Zero-Diagnosis Guardrail" : "Zero-Diagnosis Guardrail",
                    desc: "Zod-Validated Clinical JSON",
                    color: "text-sky-700 bg-sky-50",
                  },
                  {
                    icon: Zap,
                    title: lang === "hi" ? "< 2 सेकंड प्रोसेसिंग" : "< 2s AI Structuring",
                    desc: "Gemini Flash Lite Pipeline",
                    color: "text-amber-700 bg-amber-50",
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={stat.title}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className={`inline-flex rounded-xl p-2.5 ${stat.color}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-slate-900">
                        {stat.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">{stat.desc}</p>
                    </div>
                  );
                })}
              </section>

              {/* SECTION 3: END-TO-END WORKFLOW SHOWCASE (Scrollable for Judges) */}
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {lang === "hi"
                        ? "SwasthyaBridge कैसे काम करता है?"
                        : "How SwasthyaBridge Works End-to-End"}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      {lang === "hi"
                        ? "ग्रामीण मरीज़, ASHA वर्कर और डॉक्टर के बीच का पूरा पुल"
                        : "Bridging rural/elderly patients, ASHA workers, and OPD doctors in 3 clear steps"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  {[
                    {
                      step: "01",
                      title:
                        lang === "hi"
                          ? "आवाज़ + पुरानी रिपोर्ट"
                          : "Voice + Past Reports",
                      desc:
                        lang === "hi"
                          ? "मरीज़ अपनी भाषा में बोलता है और पुराने पर्चे (Photo/PDF) जोड़ता है—बिना किसी अलग Speech-to-Text के।"
                          : "Patient speaks naturally and attaches past prescriptions/PDFs—sent directly to Gemini in one multimodal call.",
                    },
                    {
                      step: "02",
                      title:
                        lang === "hi"
                          ? "AI क्लेरिफिकेशन + हिंदी ऑडियो"
                          : "AI Clarification + Audio Recap",
                      desc:
                        lang === "hi"
                          ? "AI मरीज़ को हिंदी में सारांश सुनाता है और छूटी हुई जानकारी (जैसे एलर्जी) पूछकर जवाब जोड़ता है।"
                          : "Patient hears their recap in Hindi and answers missing questions (e.g., allergies) via quick voice reply.",
                    },
                    {
                      step: "03",
                      title:
                        lang === "hi"
                          ? "1-Glance डॉक्टर कार्ड + रिमाइंडर"
                          : "Doctor Brief + Med Reminders",
                      desc:
                        lang === "hi"
                          ? "डॉक्टर को तुरंत English में टाइमलाइन, रिपोर्ट पॉइंट्स और फॉलो-अप सवाल मिलते हैं, साथ में दवाई रिमाइंडर।"
                          : "Doctor receives a structured English brief with triage flags, report findings, and daily medicine reminders.",
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <span className="inline-block rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-emerald-400">
                        STEP {item.step}
                      </span>
                      <h3 className="mt-3 text-sm font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* TAB 2: DOCTOR HANDOFF & PATIENT RECAP */}
          {activeTab === "handoff" && (
            <>
              {result || isLoading ? (
                <HandoffResult
                  result={result}
                  modelUsed={modelUsed}
                  isLoading={isLoading}
                  lang={lang}
                  autoVoiceEnabled={autoVoiceEnabled}
                  onToggleAutoVoice={() => setAutoVoiceEnabled((v) => !v)}
                  onSpeechStateChange={(speaking) => setIsAiSpeaking(speaking)}
                  onAddVoiceReply={handleAddVoiceReply}
                  onOpenReminders={() => navigateTo("reminders")}
                  onOpenDiet={() => navigateTo("diet")}
                  onReset={handleReset}
                />
              ) : (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <Stethoscope className="mx-auto h-10 w-10 text-teal-700" />
                  <h2 className="mt-3 text-lg font-bold text-slate-900">
                    {lang === "hi"
                      ? "अभी कोई Handoff तैयार नहीं है"
                      : "No Handoff Generated Yet"}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                    {lang === "hi"
                      ? "कृपया Live Voice Intake पर जाकर आवाज़ रिकॉर्ड करें या Sample OPD केस चलाएं।"
                      : "Record a voice note in Live Voice Intake or run one of the Sample OPD Cases."}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab("intake")}
                      className="rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
                    >
                      {lang === "hi" ? "Voice Intake पर जाएं" : "Go to Voice Intake"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("samples")}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {lang === "hi" ? "Sample केस देखें" : "Try Sample Cases"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 3: MEDICINE REMINDERS */}
          {activeTab === "reminders" && (
            <MedicineReminders
              key={loggedInPhone}
              lang={lang}
              phoneNumber={loggedInPhone}
              suggestedMeds={result?.doctor_handoff.medications_and_history || []}
              onDietExtracted={(diet) => setScannedDiet(diet)}
              onOpenDiet={() => setActiveTab("diet")}
              onBack={() => setActiveTab(result ? "handoff" : "intake")}
            />
          )}

          {/* TAB 4: DIET & CARE GUIDE */}
          {activeTab === "diet" && (
            <DietCareView
              lang={lang}
              phoneNumber={loggedInPhone}
              handoffSource={
                result
                  ? {
                      chiefComplaint: result.doctor_handoff.chief_complaint,
                      symptoms: result.doctor_handoff.reported_symptoms,
                      medications: result.doctor_handoff.medications_and_history,
                      clinicalFocus: result.doctor_handoff.recommended_clinical_focus,
                      diet: result.diet_and_care,
                    }
                  : null
              }
              scannedDiet={scannedDiet}
              onBack={() => setActiveTab(result ? "handoff" : "intake")}
              onGoToIntake={() => setActiveTab("intake")}
              onOpenReminders={() => setActiveTab("reminders")}
            />
          )}

          {/* TAB 5: SAMPLE OPD CASES */}
          {activeTab === "samples" && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {lang === "hi" ? "Sample OPD केस (Demo Data)" : "Sample OPD Cases"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {lang === "hi"
                    ? "शोर वाले हॉल में भी 1-क्लिक में असली Gemini API डेमो चलाने के लिए तैयार उदाहरण:"
                    : "Realistic simulated patient statements for instant live Gemini API testing:"}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {SAMPLE_CASES.map((sample) => (
                  <div
                    key={sample.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <span className="inline-block rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                        {sample.languageTag}
                      </span>
                      <h3 className="mt-3 text-base font-bold text-slate-900">
                        {sample.label}
                      </h3>
                      <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 border border-slate-100">
                        &ldquo;{sample.transcript}&rdquo;
                      </p>
                      <p className="mt-2 text-[11px] text-slate-500">
                        {sample.contextNote}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSampleRun(sample)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800"
                    >
                      <Sparkles className="h-4 w-4" />
                      {lang === "hi" ? "Gemini से चलाएं" : "Run with Gemini"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-indigo-100 bg-white/95 backdrop-blur md:hidden print:hidden"
      >
        <div className="grid grid-cols-4">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-bold transition ${
                  isActive ? "text-indigo-700" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" />
                  {item.badge && (
                    <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                  )}
                </div>
                <span>{item.mobileLabel}</span>
                {isActive && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-teal-700" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
