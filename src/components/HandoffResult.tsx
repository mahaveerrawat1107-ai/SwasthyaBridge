"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Check,
  ClipboardCopy,
  Clock,
  FileCheck2,
  FileText,
  HelpCircle,
  MessageSquareHeart,
  Mic,
  Pill,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Stethoscope,
  Volume2,
} from "lucide-react";
import type { HandoffResult as HandoffData } from "@/lib/schema";

interface HandoffResultProps {
  result: HandoffData | null;
  modelUsed: string | null;
  isLoading: boolean;
  lang: "en" | "hi";
  onAddVoiceReply: () => void;
  onOpenReminders: () => void;
  onOpenDiet: () => void;
  onReset: () => void;
}

const URGENCY_STYLES = {
  routine: {
    label: "Routine (सामान्य)",
    badge: "bg-emerald-100 text-emerald-900 border-emerald-300",
    banner: "border-emerald-200 bg-emerald-50",
  },
  prompt_review: {
    label: "Prompt Review (शीघ्र जांच)",
    badge: "bg-amber-100 text-amber-900 border-amber-300",
    banner: "border-amber-200 bg-amber-50",
  },
  urgent_review: {
    label: "Urgent Attention Needed (तुरंत जांच)",
    badge: "bg-rose-100 text-rose-900 border-rose-300",
    banner: "border-rose-300 bg-rose-50",
  },
};

export default function HandoffResult({
  result,
  modelUsed,
  isLoading,
  lang,
  onAddVoiceReply,
  onOpenReminders,
  onOpenDiet,
  onReset,
}: HandoffResultProps) {
  const [speakingMode, setSpeakingMode] = useState<"none" | "recap" | "questions">("none");
  const [copied, setCopied] = useState(false);
  const [loadingStep, setLoadingStep] = useState(1);

  useEffect(() => {
    if (!isLoading) {
      setLoadingStep(1);
      return;
    }
    const t1 = setTimeout(() => setLoadingStep(2), 1400);
    const t2 = setTimeout(() => setLoadingStep(3), 2800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isLoading]);

  const speakText = (
    text: string,
    mode: "recap" | "questions",
    detectedLang?: string
  ) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const hiVoice = voices.find((v) => v.lang.toLowerCase().includes("hi"));

    const useHindi =
      detectedLang === "hindi" ||
      detectedLang === "hinglish" ||
      lang === "hi";
    if (useHindi) {
      if (hiVoice) utterance.voice = hiVoice;
      utterance.lang = "hi-IN";
    } else {
      utterance.lang = "en-IN";
    }
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingMode("none");
    utterance.onerror = () => setSpeakingMode("none");

    setSpeakingMode(mode);
    window.speechSynthesis.speak(utterance);
  };

  // Auto-speak AI cross-questions conversationally when new result arrives
  useEffect(() => {
    if (!result || isLoading) return;
    const questions = result.clarification_questions_for_patient;
    if (questions && questions.length > 0) {
      const intro =
        result.detected_language === "english"
          ? `Hello, I noted your symptoms. To help the doctor, could you also tell me: ${questions.join(" ")}`
          : `नमस्ते, मैंने आपकी बात समझ ली है। डॉक्टर के लिए बस यह छोटी बातें और बता दें: ${questions.join(" ")}`;
      speakText(intro, "questions", result.detected_language);
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMode("none");
  };

  const handleToggleRecapSpeech = () => {
    if (!result) return;
    if (speakingMode === "recap") {
      stopSpeech();
    } else {
      speakText(result.patient_recap.summary_text, "recap", result.detected_language);
    }
  };

  const handleToggleQuestionsSpeech = () => {
    if (!result) return;
    if (speakingMode === "questions") {
      stopSpeech();
      return;
    }
    const questions =
      result.clarification_questions_for_patient.length > 0
        ? result.clarification_questions_for_patient
        : result.doctor_handoff.missing_information;
    const intro =
      result.detected_language === "english"
        ? `Could you please clarify: ${questions.join(" ")}`
        : `कृपया यह जानकारी और बता दें: ${questions.join(" ")}`;
    speakText(intro, "questions", result.detected_language);
  };

  const handleCopy = async () => {
    if (!result) return;
    const h = result.doctor_handoff;
    const formatted = [
      `SWASTHYABRIDGE DETAILED DOCTOR HANDOFF (${result.urgency_level.toUpperCase()})`,
      `Chief Complaint: ${h.chief_complaint}`,
      `History of Present Illness: ${h.history_of_present_illness}`,
      `Symptom Timeline: ${h.symptom_timeline}`,
      `Reported Symptoms: ${h.reported_symptoms.join(", ") || "None stated"}`,
      `Red Flags & Risk Factors: ${h.red_flags_and_risk_factors.join("; ") || "None noted"}`,
      `Past Report Findings: ${h.past_report_findings.join("; ") || "No past report attached"}`,
      `Medications & History: ${h.medications_and_history.join(", ") || "None stated"}`,
      `Allergies: ${h.allergies}`,
      `Recommended Clinical Focus (Vitals/Exam): ${h.recommended_clinical_focus.join("; ") || "Standard OPD assessment"}`,
      `Missing Information: ${h.missing_information.join("; ") || "None"}`,
      `Suggested Follow-up Questions:\n${h.suggested_followup_questions.map((q) => `- ${q}`).join("\n")}`,
      `\nNote: ${result.safety_disclaimer}`,
    ].join("\n\n");

    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    const steps = [
      "1. आपकी बात सुनी जा रही है...",
      "2. जानकारी समझी जा रही है...",
      "3. डॉक्टर की पर्ची तैयार हो रही है...",
    ];
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <Sparkles className="h-7 w-7 animate-pulse" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            {lang === "hi"
              ? "कृपया थोड़ा इंतज़ार करें..."
              : "Preparing Detailed Summary..."}
          </h3>
          <div className="mt-5 space-y-2.5 text-left">
            {steps.map((label, idx) => {
              const active = loadingStep >= idx + 1;
              return (
                <div
                  key={label}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    active
                      ? "border-teal-200 bg-teal-50 text-teal-900"
                      : "border-slate-100 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      active ? "bg-teal-600 animate-pulse" : "bg-slate-300"
                    }`}
                  />
                  <span>{label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (!result) return null;

  const urgency = URGENCY_STYLES[result.urgency_level];
  const h = result.doctor_handoff;
  const hasClarifications =
    result.clarification_questions_for_patient.length > 0 ||
    h.missing_information.length > 0;

  return (
    <div className="space-y-5">
      {/* 1. ELDER-FRIENDLY PATIENT RECAP CARD FIRST */}
      <div className="rounded-3xl border-2 border-teal-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-teal-800">
            <MessageSquareHeart className="h-5 w-5" />
            <h2 className="text-base font-bold uppercase tracking-wide">
              {lang === "hi"
                ? `मरीज़ के लिए सारांश (${result.patient_recap.language_label})`
                : `Patient Recap (${result.patient_recap.language_label})`}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleToggleRecapSpeech}
            className={`inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-4 py-2 text-sm font-bold shadow-sm transition ${
              speakingMode === "recap"
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-teal-700 text-white hover:bg-teal-800"
            }`}
          >
            {speakingMode === "recap" ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                रोकें (Stop)
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5" />
                आवाज़ में सुनें (Listen Recap)
              </>
            )}
          </button>
        </div>

        <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-lg leading-relaxed font-medium text-slate-900 sm:text-xl">
          {result.patient_recap.summary_text}
        </p>

        {!result.is_valid_intake && (
          <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm font-medium text-amber-900">
            {result.uncertainties_and_audio_notes.join(" ") ||
              "आवाज़ साफ़ नहीं आई, कृपया फिर से बोलें।"}
          </div>
        )}
      </div>

      {/* 2. CONVERSATIONAL AI VOICE CROSS-QUESTIONING BOX */}
      {hasClarifications && (
        <div className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white">
                <Volume2
                  className={`h-5 w-5 ${
                    speakingMode === "questions" ? "animate-bounce" : ""
                  }`}
                />
              </div>
              <div>
                <h3 className="text-lg font-bold text-amber-950">
                  {speakingMode === "questions"
                    ? "AI आपसे पूछ रहा है... (AI Speaking)"
                    : "AI के फॉलो-अप सवाल (Voice Clarification)"}
                </h3>
                <p className="text-xs font-medium text-amber-800">
                  {lang === "hi"
                    ? "पढ़ने की ज़रूरत नहीं—AI खुद सवाल बोलकर पूछ रहा है। नीचे 'जवाब बोलें' दबाकर उत्तर दें।"
                    : "AI speaks these clarifying questions aloud—tap 'Reply by Voice' to answer."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleQuestionsSpeech}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm transition ${
                speakingMode === "questions"
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-white text-amber-900 border border-amber-300 hover:bg-amber-100"
              }`}
            >
              {speakingMode === "questions" ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  रोकें (Stop AI)
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" />
                  सवाल फिर सुनें (Replay AI)
                </>
              )}
            </button>
          </div>

          <ul className="mt-3 list-disc space-y-1.5 pl-6 text-sm sm:text-base font-medium text-amber-950">
            {(result.clarification_questions_for_patient.length > 0
              ? result.clarification_questions_for_patient
              : h.missing_information
            ).map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onAddVoiceReply();
            }}
            className="mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-amber-700"
          >
            <Mic className="h-5 w-5" />
            जवाब बोलकर दें (Reply by Voice)
          </button>
        </div>
      )}

      {/* 3. DETAILED DOCTOR HANDOFF BRIEF (ENGLISH) */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className={`rounded-t-3xl border-b p-4 sm:p-5 ${urgency.banner}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                <Stethoscope className="h-5 w-5 text-teal-700" />
                Detailed Doctor Handoff Brief (English)
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${urgency.badge}`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {urgency.label}
              </span>
            </div>
            {modelUsed && (
              <span className="font-mono text-[11px] text-slate-500">
                {modelUsed} • Confidence: {result.confidence_level}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs font-medium text-slate-700">
            <strong>Triage Rationale:</strong> {result.urgency_reason}
          </p>
        </div>

        <div className="space-y-4 p-5">
          {/* Chief Complaint + Timeline */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <FileText className="h-3.5 w-3.5 text-teal-700" />
                Chief Complaint
              </p>
              <p className="mt-1.5 text-sm font-bold text-slate-900">
                {h.chief_complaint}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Clock className="h-3.5 w-3.5 text-teal-700" />
                Symptom Timeline
              </p>
              <p className="mt-1.5 text-sm text-slate-800">{h.symptom_timeline}</p>
            </div>
          </div>

          {/* History of Present Illness (Detailed Clinical Narrative) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              History of Present Illness (HPI)
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
              {h.history_of_present_illness}
            </p>
          </div>

          {/* Reported Symptoms */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Reported Symptoms
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {h.reported_symptoms.length > 0 ? (
                h.reported_symptoms.map((sym, idx) => (
                  <span
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800"
                  >
                    {sym}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">None explicitly stated</span>
              )}
            </div>
          </div>

          {/* Red Flags & Risk Factors + Recommended Clinical Focus */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-900">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                Red Flags & Risk Factors
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs sm:text-sm text-slate-800">
                {h.red_flags_and_risk_factors.length > 0 ? (
                  h.red_flags_and_risk_factors.map((rf, idx) => (
                    <li key={idx}>{rf}</li>
                  ))
                ) : (
                  <li className="text-slate-500">No acute red flags reported</li>
                )}
              </ul>
            </div>

            <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-900">
                <Activity className="h-3.5 w-3.5 text-teal-700" />
                Recommended Clinical Focus (Exam/Vitals)
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs sm:text-sm text-slate-800">
                {h.recommended_clinical_focus.length > 0 ? (
                  h.recommended_clinical_focus.map((cf, idx) => (
                    <li key={idx}>{cf}</li>
                  ))
                ) : (
                  <li className="text-slate-500">Standard vitals & OPD evaluation</li>
                )}
              </ul>
            </div>
          </div>

          {/* Past Report Findings */}
          {h.past_report_findings.length > 0 && (
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-900">
                <FileCheck2 className="h-4 w-4 text-teal-700" />
                Past Report & Prescription Findings
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs sm:text-sm text-slate-800">
                {h.past_report_findings.map((finding, idx) => (
                  <li key={idx}>{finding}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Medications & Allergies */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Pill className="h-3.5 w-3.5 text-teal-700" />
                Medications & History
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs sm:text-sm text-slate-700">
                {h.medications_and_history.length > 0 ? (
                  h.medications_and_history.map((m, idx) => <li key={idx}>{m}</li>)
                ) : (
                  <li className="text-slate-400">None mentioned</li>
                )}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Allergies
              </p>
              <p className="mt-2 text-xs sm:text-sm font-semibold text-slate-800">
                {h.allergies}
              </p>
            </div>
          </div>

          {h.missing_information.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                Missing Information Alerts
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-amber-900">
                {h.missing_information.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
              <HelpCircle className="h-4 w-4 text-teal-700" />
              Suggested Follow-Up Questions for Clinician
            </p>
            <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs sm:text-sm text-slate-800">
              {h.suggested_followup_questions.map((q, idx) => (
                <li key={idx}>{q}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-slate-200 bg-slate-50 px-5 py-4">
          <p className="text-[11px] text-slate-500">{result.safety_disclaimer}</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onOpenDiet();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              🥗 {lang === "hi" ? "खानपान व परहेज़" : "Diet & Care"}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onOpenReminders();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-100"
            >
              <Pill className="h-4 w-4" />
              {lang === "hi" ? "दवाई रिमाइंडर" : "Medicine Reminders"}
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  Copied!
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-4 w-4" />
                  Copy Doctor Note
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onReset();
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              नया मरीज़ (New Patient)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
