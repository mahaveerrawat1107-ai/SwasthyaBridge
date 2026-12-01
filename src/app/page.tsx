"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  FileText,
  Mic,
  Pill,
  RotateCcw,
  Sparkles,
  Square,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import HandoffResult from "@/components/HandoffResult";
import MedicineReminders from "@/components/MedicineReminders";
import { SAMPLE_CASES, SampleCase } from "@/lib/samples";
import type { HandoffResult as HandoffData } from "@/lib/schema";

const MAX_SECONDS = 60;

function toFriendlyError(raw: string, lang: "en" | "hi"): string {
  const lower = raw.toLowerCase();
  if (lower.includes("api_key") || lower.includes("not configured") || lower.includes("api key not valid")) {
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
  if (lower.includes("429") || lower.includes("503") || lower.includes("high demand") || lower.includes("quota")) {
    return lang === "hi"
      ? "सर्वर अभी व्यस्त है, कृपया 5 सेकंड बाद दोबारा प्रयास करें।"
      : "Server is busy right now. Please try again in 5 seconds.";
  }
  return lang === "hi"
    ? `कुछ गड़बड़ हुई, कृपया दोबारा प्रयास करें। (${raw})`
    : `Something went wrong, please try again. (${raw})`;
}

export default function HomePage() {
  const [lang, setLang] = useState<"hi" | "en">("hi");
  const [screen, setScreen] = useState<"intake" | "result" | "reminders">("intake");

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  // Reports & optional notes
  const [reportFiles, setReportFiles] = useState<File[]>([]);
  const [textInput, setTextInput] = useState("");
  const [isReplyMode, setIsReplyMode] = useState(false);

  // API state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<HandoffData | null>(null);
  const [modelUsed, setModelUsed] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!audioBlob) {
      setAudioUrl(null);
      return;
    }
    const url = URL.createObjectURL(audioBlob);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [audioBlob]);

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
    setMicError(null);
    setError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        lang === "hi"
          ? "इस ब्राउज़र में माइक उपलब्ध नहीं है। नीचे Demo Sample बटन का उपयोग करें।"
          : "Microphone is not supported in this browser. Use a Demo Sample below."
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
          ? "माइक की अनुमति नहीं मिली। कृपया ब्राउज़र में माइक चालू करें या नीचे Demo Sample चुनें।"
          : "Microphone permission denied. Please allow mic access or try a Demo Sample below."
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
    setScreen("result");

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
      setScreen("intake");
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
    setScreen("intake");
  };

  const handleReset = () => {
    setAudioBlob(null);
    setSeconds(0);
    setReportFiles([]);
    setTextInput("");
    setIsReplyMode(false);
    setResult(null);
    setModelUsed(null);
    setError(null);
    setMicError(null);
    setScreen("intake");
  };

  const handleReportSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setReportFiles((prev) => [...prev, ...files].slice(0, 3));
      setError(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Ultra-Clean Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">
                SwasthyaBridge
              </p>
              <p className="text-[11px] font-medium text-teal-800">
                ASHA / Family Assisted Mode • Simple Voice Intake
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScreen("reminders")}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100"
            >
              <Pill className="h-3.5 w-3.5" />
              {lang === "hi" ? "दवाई रिमाइंडर" : "Reminders"}
            </button>

            <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  lang === "hi" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
                }`}
              >
                हिंदी
              </button>
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  lang === "en" ? "bg-white text-teal-800 shadow-sm" : "text-slate-600"
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Single-Screen Centered Container */}
      <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-8">
        {screen === "reminders" ? (
          <MedicineReminders
            lang={lang}
            suggestedMeds={result?.doctor_handoff.medications_and_history || []}
            onBack={() => setScreen(result ? "result" : "intake")}
          />
        ) : screen === "result" ? (
          <HandoffResult
            result={result}
            modelUsed={modelUsed}
            isLoading={isLoading}
            lang={lang}
            onAddVoiceReply={handleAddVoiceReply}
            onOpenReminders={() => setScreen("reminders")}
            onReset={handleReset}
          />
        ) : (
          <div className="space-y-6">
            {/* Clarification Reply Banner (Only shown when adding a voice reply) */}
            {isReplyMode && result && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4">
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
                      setScreen("result");
                    }}
                    className="rounded-lg px-2 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Main High-Contrast Voice Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                {lang === "hi"
                  ? "मरीज़ की तकलीफ़ बोलकर बताएं"
                  : "Speak Patient Symptoms Clearly"}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {lang === "hi"
                  ? "हिंदी, Hinglish या English में आराम से बोलें—AI डॉक्टर के लिए साफ पर्ची बना देगा।"
                  : "Speak in Hindi, Hinglish, or English—AI prepares a clear summary for the doctor."}
              </p>

              {/* Giant Thumb-Friendly Primary Button */}
              <div className="mt-6 flex flex-col items-center gap-3">
                {!isRecording && !audioBlob && (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-emerald-700 active:scale-[0.99]"
                  >
                    <Mic className="h-7 w-7" />
                    बोलना शुरू करें (Tap to Speak)
                  </button>
                )}

                {isRecording && (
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
                    <span className="ml-1 rounded-lg bg-rose-800/70 px-2.5 py-1 font-mono text-sm">
                      {formatTime(seconds)} / 00:60
                    </span>
                  </button>
                )}

                {audioBlob && !isRecording && (
                  <div className="w-full space-y-3">
                    {audioUrl && (
                      <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
                        <Volume2 className="h-5 w-5 shrink-0 text-emerald-700" />
                        <audio controls src={audioUrl} className="h-9 w-full" />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => submitIntake()}
                      className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-teal-700 px-6 py-4 text-lg font-bold text-white shadow-md transition hover:bg-teal-800 active:scale-[0.99]"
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
                      className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
                    >
                      <RotateCcw className="h-4 w-4" />
                      फिर से बोलें (Re-record)
                    </button>
                  </div>
                )}
              </div>

              {micError && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-left text-sm font-medium text-amber-900">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <span>{micError}</span>
                </div>
              )}

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-left text-sm font-medium text-rose-900">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Tucked Secondary Option: Past Report / Prescription Photo or PDF */}
              <div className="mt-6 border-t border-slate-100 pt-5">
                <label className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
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
                  <div className="mt-3 space-y-2 text-left">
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
                        className="mt-2 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-teal-800"
                      >
                        <Sparkles className="h-5 w-5" />
                        डॉक्टर के लिए पर्ची बनाएं (Create Handoff)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Compact Demo Sample Cases (For Quick Testing / Noisy Halls) */}
            <div className="rounded-2xl border border-slate-200 bg-white/90 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Demo Sample Cases (For Quick Testing)
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {SAMPLE_CASES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSampleRun(sample)}
                    className="flex min-h-[56px] flex-col items-start justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left transition hover:border-teal-400 hover:bg-teal-50/50"
                  >
                    <span className="text-xs font-bold text-slate-800">
                      {sample.label}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                      {sample.languageTag}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
