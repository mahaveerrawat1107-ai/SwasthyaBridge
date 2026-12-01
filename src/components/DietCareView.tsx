"use client";

import React, { useState } from "react";
import {
  Apple,
  ArrowLeft,
  BellPlus,
  Check,
  FileText,
  Mic,
  ShieldCheck,
  Sparkles,
  Square,
  Stethoscope,
  UtensilsCrossed,
  Volume2,
} from "lucide-react";

export interface DietCareData {
  foods_to_eat: string[];
  foods_to_avoid: string[];
  daily_care_reminders: string[];
  doctor_confirm_note: string;
}

export interface HandoffDietSource {
  chiefComplaint: string;
  symptoms: string[];
  medications: string[];
  clinicalFocus: string[];
  diet: DietCareData;
}

interface DietCareViewProps {
  lang: "en" | "hi";
  phoneNumber: string;
  handoffSource: HandoffDietSource | null;
  scannedDiet: DietCareData | null;
  onBack: () => void;
  onGoToIntake: () => void;
  onOpenReminders: () => void;
}

type DietSourceMode = "handoff" | "prescription" | "presets";

const SAMPLE_DIET_PRESETS: Record<
  "en" | "hi",
  { id: string; label: string; data: DietCareData }[]
> = {
  en: [
    {
      id: "fever",
      label: "Fever & Weakness Care",
      data: {
        foods_to_eat: [
          "Warm moong dal khichdi or soft daliya",
          "Lukewarm water, ORS, or coconut water regularly",
          "Light vegetable soup and soft seasonal fruits (banana, papaya)",
        ],
        foods_to_avoid: [
          "Deep-fried, oily, or heavy street food",
          "Ice-cold drinks, ice cream, and packaged juices",
          "Excess spicy or heavy restaurant gravies",
        ],
        daily_care_reminders: [
          "Drink 1 glass lukewarm water + light meal (Morning)",
          "Hydration & ORS check (Afternoon)",
          "Light warm khichdi before medicines (Night)",
        ],
        doctor_confirm_note:
          "General wellness guidance. Please confirm specific dietary restrictions with your doctor.",
      },
    },
    {
      id: "bp",
      label: "Blood Pressure Wellness",
      data: {
        foods_to_eat: [
          "Home-cooked dal, roti, and fresh green vegetables with minimal salt",
          "Potassium-rich fruits like banana and fresh salad without chaat masala",
          "Adequate plain water throughout the day",
        ],
        foods_to_avoid: [
          "Pickles (achaar), papad, namkeen, and packaged salty snacks",
          "Extra table salt added on top of cooked food",
          "Excessive tea/coffee and fried snacks",
        ],
        daily_care_reminders: [
          "Low-salt breakfast before BP medicine (Morning)",
          "Avoid papad/pickle at lunch (Afternoon)",
          "Light low-salt dinner by 8:30 PM (Night)",
        ],
        doctor_confirm_note:
          "General wellness guidance. Please confirm sodium or fluid limits with your doctor.",
      },
    },
  ],
  hi: [
    {
      id: "fever",
      label: "बुखार और कमज़ोरी देखभाल",
      data: {
        foods_to_eat: [
          "हल्की मूंग दाल खिचड़ी या नरम दलिया",
          "गुनगुना पानी, ORS या नारियल पानी थोड़ी-थोड़ी देर में",
          "हल्का सब्ज़ी सूप और नरम फल (केला, पपीता)",
        ],
        foods_to_avoid: [
          "तला-भुना, ज़्यादा तेल वाला या बाहर का खाना",
          "बहुत ठंडा पानी, आइसक्रीम और डिब्बाबंद जूस",
          "तीखा मसालेदार और भारी भोजन",
        ],
        daily_care_reminders: [
          "सुबह गुनगुना पानी और हल्का नाश्ता लें",
          "दोपहर में पानी और ORS का ध्यान रखें",
          "रात को दवाई से पहले हल्की खिचड़ी लें",
        ],
        doctor_confirm_note:
          "यह सामान्य देखभाल गाइड है। कृपया अपने डॉक्टर से विशेष परहेज़ ज़रूर कन्फर्म करें।",
      },
    },
    {
      id: "bp",
      label: "ब्लड प्रेशर (BP) खानपान",
      data: {
        foods_to_eat: [
          "कम नमक वाली घर की दाल, रोटी और हरी सब्ज़ियाँ",
          "ताज़े फल और बिना ऊपर से नमक वाला सलाद",
          "दिन भर में पर्याप्त सादा पानी",
        ],
        foods_to_avoid: [
          "अचार, पापड़, नमकीन और पैकेट वाले नमकीन स्नैक्स",
          "खाने के ऊपर से अलग नमक डालना",
          "ज़्यादा चाय-कॉफी और तले हुए पकौड़े/समोसे",
        ],
        daily_care_reminders: [
          "सुबह कम नमक वाला नाश्ता और BP की गोली लें",
          "दोपहर के खाने में अचार/पापड़ से बचें",
          "रात 8:30 बजे तक हल्का और कम नमक भोजन करें",
        ],
        doctor_confirm_note:
          "यह सामान्य देखभाल गाइड है। कृपया नमक और पानी की मात्रा अपने डॉक्टर से कन्फर्म करें।",
      },
    },
  ],
};

export default function DietCareView({
  lang,
  phoneNumber,
  handoffSource,
  scannedDiet,
  onBack,
  onGoToIntake,
  onOpenReminders,
}: DietCareViewProps) {
  const defaultMode: DietSourceMode = handoffSource
    ? "handoff"
    : scannedDiet
      ? "prescription"
      : "handoff";

  const [mode, setMode] = useState<DietSourceMode>(defaultMode);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [addedToReminders, setAddedToReminders] = useState(false);

  const activeData: DietCareData | null =
    mode === "handoff"
      ? handoffSource?.diet || null
      : mode === "prescription"
        ? scannedDiet
        : SAMPLE_DIET_PRESETS[lang][selectedPresetIdx].data;

  const handleToggleSpeech = () => {
    if (!activeData || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const spoken =
      lang === "hi"
        ? `खानपान और परहेज गाइड। क्या खाएं: ${activeData.foods_to_eat.join(", ")}। क्या न खाएं: ${activeData.foods_to_avoid.join(", ")}। ${activeData.doctor_confirm_note}`
        : `Diet and care precautions. What to eat: ${activeData.foods_to_eat.join(", ")}. What to avoid: ${activeData.foods_to_avoid.join(", ")}. ${activeData.doctor_confirm_note}`;

    const utt = new SpeechSynthesisUtterance(spoken);
    const voices = window.speechSynthesis.getVoices();
    const hiVoice = voices.find((v) => v.lang.toLowerCase().includes("hi"));
    if (lang === "hi" && hiVoice) utt.voice = hiVoice;
    utt.lang = lang === "hi" ? "hi-IN" : "en-IN";
    utt.rate = 0.95;
    utt.onend = () => setIsSpeaking(false);
    utt.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  const handleAddDietReminders = () => {
    if (!activeData) return;
    const storageKey = `swasthyabridge_reminders_v2_${phoneNumber.replace(
      /\s+/g,
      ""
    )}`;
    try {
      const existingRaw = localStorage.getItem(storageKey);
      const existing = existingRaw ? JSON.parse(existingRaw) : [];

      const slots: { slot: "morning" | "afternoon" | "night"; time: string }[] = [
        { slot: "morning", time: "08:30" },
        { slot: "afternoon", time: "13:30" },
        { slot: "night", time: "20:30" },
      ];

      const newItems = activeData.daily_care_reminders.map((text, idx) => {
        const chosen = slots[idx % slots.length];
        return {
          id: `diet-${Date.now()}-${idx}`,
          name: `🥗 ${text}`,
          dosage: lang === "hi" ? "खानपान / परहेज़" : "Diet & Precaution",
          slot: chosen.slot,
          time: chosen.time,
          meal: "anytime",
          takenToday: false,
        };
      });

      localStorage.setItem(storageKey, JSON.stringify([...newItems, ...existing]));
      setAddedToReminders(true);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && "speechSynthesis" in window) {
              window.speechSynthesis.cancel();
            }
            onBack();
          }}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          {lang === "hi" ? "वापस जाएं" : "Back"}
        </button>

        {activeData && (
          <button
            type="button"
            onClick={handleToggleSpeech}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold shadow-sm transition ${
              isSpeaking
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-teal-700 text-white hover:bg-teal-800"
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                {lang === "hi" ? "रोकें (Stop)" : "Stop Audio"}
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                {lang === "hi" ? "आवाज़ में सुनें (Listen Diet)" : "Listen Diet Guide"}
              </>
            )}
          </button>
        )}
      </div>

      {/* Main Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold text-slate-900">
          {lang === "hi"
            ? "खानपान और परहेज़ (Diet & Precautions)"
            : "Indian Diet & Precaution Guide"}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          {lang === "hi"
            ? "चुनें कि आप किस आधार पर खानपान व परहेज़ देखना चाहते हैं:"
            : "Choose the source for personalized diet precautions and daily meal reminders:"}
        </p>

        {/* Source Option Selector */}
        <div className="mt-4 flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode("handoff");
              setAddedToReminders(false);
            }}
            className={`inline-flex flex-1 min-w-[160px] items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
              mode === "handoff"
                ? "bg-white text-teal-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Stethoscope className="h-4 w-4" />
            {lang === "hi" ? "Doctor Handoff Notes से" : "According to Doctor Handoff"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("prescription");
              setAddedToReminders(false);
            }}
            className={`inline-flex flex-1 min-w-[160px] items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
              mode === "prescription"
                ? "bg-white text-teal-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-4 w-4" />
            {lang === "hi" ? "स्कैन किए पर्चे से" : "From Scanned Prescription"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode("presets");
              setAddedToReminders(false);
            }}
            className={`inline-flex flex-1 min-w-[150px] items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
              mode === "presets"
                ? "bg-white text-teal-800 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            {lang === "hi" ? "सामान्य गाइड (Presets)" : "General Wellness Presets"}
          </button>
        </div>

        {/* Doctor Handoff Context Banner when mode === "handoff" */}
        {mode === "handoff" && handoffSource && (
          <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50/50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-900">
              <Stethoscope className="h-4 w-4 text-teal-700" />
              {lang === "hi"
                ? "Doctor Handoff Notes का संदर्भ"
                : "Matched to Doctor Handoff Notes"}
            </p>
            <p className="mt-1.5 text-sm font-bold text-slate-900">
              {handoffSource.chiefComplaint}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {handoffSource.symptoms.map((s, i) => (
                <span
                  key={i}
                  className="rounded-lg border border-teal-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-900"
                >
                  {s}
                </span>
              ))}
              {handoffSource.medications.map((m, i) => (
                <span
                  key={`m-${i}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                >
                  💊 {m}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Empty state if handoff or prescription selected before running one */}
        {!activeData && (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {mode === "handoff"
                ? lang === "hi"
                  ? "अभी कोई Doctor Handoff Notes तैयार नहीं हैं। पहले Voice Intake या Sample Demo चलाएं।"
                  : "No Doctor Handoff Notes generated yet. Run Voice Intake or a Sample Demo first."
                : lang === "hi"
                  ? "अभी कोई पर्चा स्कैन नहीं हुआ है। Medicine Reminders में जाकर पर्चा अपलोड करें।"
                  : "No prescription scanned yet. Upload a prescription in Medicine Reminders first."}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {mode === "handoff" ? (
                <button
                  type="button"
                  onClick={onGoToIntake}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                >
                  <Mic className="h-4 w-4" />
                  {lang === "hi" ? "Voice Intake पर जाएं" : "Go to Voice Intake"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenReminders}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                >
                  {lang === "hi" ? "पर्चा स्कैन करें" : "Scan Prescription"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setMode("presets")}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                {lang === "hi" ? "सामान्य गाइड देखें" : "View General Presets"}
              </button>
            </div>
          </div>
        )}

        {/* Preset Selector when mode === "presets" */}
        {mode === "presets" && (
          <div className="mt-4 flex flex-wrap gap-2">
            {SAMPLE_DIET_PRESETS[lang].map((preset, idx) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedPresetIdx(idx);
                  setAddedToReminders(false);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  selectedPresetIdx === idx
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {/* Diet Eat vs Avoid Cards */}
        {activeData && (
          <>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-base font-bold text-emerald-900">
                  <Apple className="h-5 w-5 text-emerald-600" />
                  {lang === "hi" ? "क्या खाएं (What to Eat)" : "What to Eat (Safe Foods)"}
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm font-medium text-slate-800">
                  {activeData.foods_to_eat.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border-2 border-rose-200 bg-rose-50/50 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-base font-bold text-rose-900">
                  <UtensilsCrossed className="h-5 w-5 text-rose-600" />
                  {lang === "hi" ? "क्या न खाएं (What to Avoid)" : "What to Avoid"}
                </h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm font-medium text-slate-800">
                  {activeData.foods_to_avoid.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-teal-950">
                    {lang === "hi"
                      ? "दैनिक खानपान व पानी रिमाइंडर (Daily Meal & Hydration Alerts)"
                      : "Daily Meal & Hydration Reminders"}
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs sm:text-sm text-slate-800">
                    {activeData.daily_care_reminders.map((rem, idx) => (
                      <li key={idx}>{rem}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleAddDietReminders}
                    disabled={addedToReminders}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:bg-emerald-600"
                  >
                    {addedToReminders ? (
                      <>
                        <Check className="h-4 w-4" />
                        {lang === "hi" ? "रिमाइंडर जुड़ गए!" : "Added to Reminders!"}
                      </>
                    ) : (
                      <>
                        <BellPlus className="h-4 w-4" />
                        {lang === "hi"
                          ? "रिमाइंडर अलार्म में जोड़ें"
                          : "Add to Daily Alarms"}
                      </>
                    )}
                  </button>

                  {addedToReminders && (
                    <button
                      type="button"
                      onClick={onOpenReminders}
                      className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                    >
                      {lang === "hi" ? "अलार्म देखें →" : "View Alarms →"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <p className="mt-4 flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs font-semibold text-slate-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-teal-700" />
              {activeData.doctor_confirm_note}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
