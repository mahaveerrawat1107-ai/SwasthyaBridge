"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Pill,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";

import type { DietCareData } from "@/components/DietCareView";

export interface ReminderItem {
  id: string;
  name: string;
  genericSalt?: string;
  dosage?: string;
  slot: "morning" | "afternoon" | "night";
  time: string; // HH:MM 24h format
  meal?: "before_food" | "after_food" | "anytime";
  duration?: string;
  unclearWarning?: string;
  takenToday: boolean;
}

interface MedicineRemindersProps {
  lang: "en" | "hi";
  phoneNumber: string;
  suggestedMeds: string[];
  onDietExtracted?: (diet: DietCareData) => void;
  onOpenDiet?: () => void;
  onBack: () => void;
}

const STORAGE_KEY = "swasthyabridge_reminders_v2";

const DEFAULT_TIMES: Record<"morning" | "afternoon" | "night", string> = {
  morning: "08:00",
  afternoon: "13:00",
  night: "21:00",
};

const SLOT_LABELS = {
  en: { morning: "Morning", afternoon: "Afternoon", night: "Night" },
  hi: { morning: "सुबह", afternoon: "दोपहर", night: "रात" },
};

const MEAL_LABELS = {
  en: {
    before_food: "Before food",
    after_food: "After food",
    anytime: "Anytime",
  },
  hi: {
    before_food: "खाने से पहले",
    after_food: "खाने के बाद",
    anytime: "कभी भी",
  },
};

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + idx * 0.18 + 0.45
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.45);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

export default function MedicineReminders({
  lang,
  phoneNumber,
  suggestedMeds,
  onDietExtracted,
  onOpenDiet,
  onBack,
}: MedicineRemindersProps) {
  const storageKey = `${STORAGE_KEY}_${phoneNumber.replace(/\s+/g, "")}`;
  const [items, setItems] = useState<ReminderItem[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [duplicateWarnings, setDuplicateWarnings] = useState<string[]>([]);
  const [dietExtractedFlag, setDietExtractedFlag] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);
  const [activeAlarm, setActiveAlarm] = useState<ReminderItem | null>(null);
  const [testCountdown, setTestCountdown] = useState<number | null>(null);

  // Manual fallback form
  const [medName, setMedName] = useState("");
  const [slot, setSlot] = useState<"morning" | "afternoon" | "night">("morning");

  const persist = (next: ReminderItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const triggerAlarm = (item: ReminderItem) => {
    setActiveAlarm(item);
    playGentleChime();

    const mealText =
      item.meal && item.meal !== "anytime"
        ? lang === "hi"
          ? MEAL_LABELS.hi[item.meal]
          : MEAL_LABELS.en[item.meal]
        : "";
    const spoken =
      lang === "hi"
        ? `दवाई लेने का समय हो गया है। कृपया ${mealText ? mealText + " " : ""}${item.name} ${item.dosage ? item.dosage : ""} लें।`
        : `Time to take your medicine: ${item.name} ${item.dosage || ""} ${mealText}`.trim();

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(spoken);
      const voices = window.speechSynthesis.getVoices();
      const hiVoice = voices.find((v) => v.lang.toLowerCase().includes("hi"));
      if (lang === "hi" && hiVoice) utt.voice = hiVoice;
      utt.lang = lang === "hi" ? "hi-IN" : "en-IN";
      window.speechSynthesis.speak(utt);
    }

    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      new Notification("SwasthyaBridge Medicine Alarm", { body: spoken });
    }
  };

  // Real-time 20-second clock check for scheduled alarms
  useEffect(() => {
    const firedThisMinute = new Set<string>();
    const interval = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;

      for (const item of items) {
        const key = `${item.id}-${hhmm}`;
        if (!item.takenToday && item.time === hhmm && !firedThisMinute.has(key)) {
          firedThisMinute.add(key);
          triggerAlarm(item);
          break;
        }
      }
    }, 20000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, lang]);

  const handleScanPrescription = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanError(null);
    setScanSuccess(null);

    try {
      const fd = new FormData();
      fd.append("report", file);
      fd.append("lang", lang);
      const res = await fetch("/api/extract-medicines", {
        method: "POST",
        body: fd,
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || "Scan failed");

      const extracted = payload.data;
      if (!extracted.is_prescription_found || extracted.medicines.length === 0) {
        setScanError(
          lang === "hi"
            ? "इस रिपोर्ट में साफ दवाइयाँ नहीं मिलीं। कृपया साफ पर्चे की फोटो अपलोड करें।"
            : "No clear medicines were found in this document. Please upload a clearer prescription."
        );
        return;
      }

      const newReminders: ReminderItem[] = [];
      for (const med of extracted.medicines) {
        const medSlots: ("morning" | "afternoon" | "night")[] =
          med.slots.length > 0 ? med.slots : ["morning"];
        for (const s of medSlots) {
          newReminders.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: med.medicine_name,
            genericSalt: med.generic_salt,
            dosage: med.dosage,
            slot: s,
            time: DEFAULT_TIMES[s],
            meal: med.meal_instruction,
            duration: med.duration_days,
            unclearWarning: med.unclear_warning,
            takenToday: false,
          });
        }
      }

      setDuplicateWarnings(extracted.duplicate_salt_warnings || []);
      if (extracted.diet_and_care && onDietExtracted) {
        onDietExtracted(extracted.diet_and_care);
        setDietExtractedFlag(true);
      }

      persist([...newReminders, ...items]);
      setScanSuccess(
        lang === "hi"
          ? `पर्चे से ${newReminders.length} दवाई स्लॉट अपने-आप सेट हो गए!`
          : `Auto-scheduled ${newReminders.length} reminder slots from your prescription!`
      );
    } catch (err: unknown) {
      setScanError(
        err instanceof Error
          ? err.message
          : "Could not read prescription. Please try again."
      );
    } finally {
      setIsScanning(false);
      e.target.value = "";
    }
  };

  const handleTestAlarm5s = () => {
    const target: ReminderItem = items[0] || {
      id: "demo-alarm",
      name: "Telma 40",
      dosage: "1 tablet",
      slot: "morning",
      time: "08:00",
      meal: "after_food",
      takenToday: false,
    };

    setTestCountdown(5);
    let sec = 5;
    const timer = setInterval(() => {
      sec -= 1;
      if (sec <= 0) {
        clearInterval(timer);
        setTestCountdown(null);
        triggerAlarm(target);
      } else {
        setTestCountdown(sec);
      }
    }, 1000);
  };

  const handleDownloadCalendar = () => {
    if (items.length === 0) return;
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");

    const events = items
      .map((item) => {
        const [hh, min] = item.time.split(":");
        const dtStart = `${yyyy}${mm}${dd}T${hh}${min}00`;
        return [
          "BEGIN:VEVENT",
          `SUMMARY:Take ${item.name} ${item.dosage ? `(${item.dosage})` : ""}`,
          `DESCRIPTION:SwasthyaBridge Medicine Reminder (${SLOT_LABELS.en[item.slot]})`,
          `DTSTART:${dtStart}`,
          "DURATION:PT15M",
          "RRULE:FREQ=DAILY;COUNT=7",
          "BEGIN:VALARM",
          "TRIGGER:-PT0M",
          "ACTION:DISPLAY",
          `DESCRIPTION:Time to take ${item.name}`,
          "END:VALARM",
          "END:VEVENT",
        ].join("\r\n");
      })
      .join("\r\n");

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SwasthyaBridge//Medicine Reminders//EN",
      events,
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "swasthyabridge-medicines.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  const enableNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifyStatus(
        lang === "hi"
          ? "इस ब्राउज़र में नोटिफिकेशन सपोर्ट नहीं है।"
          : "Notifications not supported in this browser."
      );
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifyStatus(
      perm === "granted"
        ? lang === "hi"
          ? "नोटिफिकेशन चालू हो गया है!"
          : "Browser notifications enabled!"
        : lang === "hi"
          ? "नोटिफिकेशन की अनुमति नहीं मिली, लेकिन आवाज़ अलार्म काम करेगा।"
          : "Notification permission declined; voice alarm still works."
    );
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim()) return;
    const newItem: ReminderItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: medName.trim(),
      slot,
      time: DEFAULT_TIMES[slot],
      takenToday: false,
    };
    persist([newItem, ...items]);
    setMedName("");
  };

  return (
    <div className="space-y-5">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          {lang === "hi" ? "वापस जाएं" : "Back"}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={enableNotifications}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
          >
            <Bell className="h-4 w-4" />
            {lang === "hi" ? "अलर्ट चालू करें" : "Enable Alerts"}
          </button>

          <button
            type="button"
            onClick={handleTestAlarm5s}
            disabled={testCountdown !== null}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600 disabled:opacity-60"
          >
            <Volume2 className="h-4 w-4" />
            {testCountdown !== null
              ? lang === "hi"
                ? `अलार्म ${testCountdown}s में...`
                : `Alarm in ${testCountdown}s...`
              : lang === "hi"
                ? "5s अलार्म टेस्ट करें"
                : "Test 5s Alarm"}
          </button>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadCalendar}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <CalendarPlus className="h-4 w-4" />
              {lang === "hi" ? "Phone Calendar (.ics)" : "Add to Phone Calendar"}
            </button>
          )}
        </div>
      </div>

      {notifyStatus && (
        <p className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900">
          {notifyStatus}
        </p>
      )}

      {/* Active Ringing Alarm Popup */}
      {activeAlarm && (
        <div className="rounded-2xl border-2 border-rose-400 bg-rose-50 p-4 shadow-md animate-pulse">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-rose-700">
                ⏰ {lang === "hi" ? "दवाई का अलार्म!" : "Medicine Alarm!"}
              </p>
              <p className="mt-0.5 text-lg font-bold text-slate-900">
                {activeAlarm.name}{" "}
                {activeAlarm.dosage ? `(${activeAlarm.dosage})` : ""}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  persist(
                    items.map((it) =>
                      it.id === activeAlarm.id ? { ...it, takenToday: true } : it
                    )
                  );
                  setActiveAlarm(null);
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {lang === "hi" ? "दवाई ले ली (Taken)" : "Mark Taken"}
              </button>
              <button
                type="button"
                onClick={() => setActiveAlarm(null)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
              >
                {lang === "hi" ? "बंद करें" : "Dismiss"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PROMINENT 1-CLICK PRESCRIPTION SCANNER */}
      <div className="rounded-3xl border-2 border-teal-200 bg-gradient-to-br from-white to-teal-50/40 p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 className="text-lg font-bold text-slate-900">
              {lang === "hi"
                ? "डॉक्टर का पर्चा / रिपोर्ट अपलोड करें (Auto Schedule)"
                : "Upload Doctor Prescription / Report (Auto Schedule)"}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              {lang === "hi"
                ? "अब बार-बार दवाई टाइप करने की ज़रूरत नहीं! पर्चा (Photo या PDF) डालें—Gemini खुद दवाई, समय (सुबह/दोपहर/रात) और अलार्म सेट कर देगा।"
                : "No manual typing needed! Upload a prescription photo or PDF—Gemini reads every medicine, frequency, and sets your alarm schedule automatically."}
            </p>

            <label className="mt-4 flex min-h-[56px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:from-teal-700 hover:to-emerald-700">
              {isScanning ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {lang === "hi"
                    ? "Gemini पर्चा पढ़ रहा है..."
                    : "Gemini is scanning prescription..."}
                </>
              ) : (
                <>
                  <Upload className="h-5 w-5" />
                  {lang === "hi"
                    ? "पर्चा / मेडिकल रिपोर्ट चुनें (Photo / PDF)"
                    : "Scan Prescription Photo / PDF"}
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleScanPrescription}
                disabled={isScanning}
                className="hidden"
              />
            </label>

            {scanSuccess && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900">
                <span>✓ {scanSuccess}</span>
                {dietExtractedFlag && onOpenDiet && (
                  <button
                    type="button"
                    onClick={onOpenDiet}
                    className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                  >
                    {lang === "hi"
                      ? "खानपान व परहेज़ देखें →"
                      : "View Diet & Care Guide →"}
                  </button>
                )}
              </div>
            )}
            {duplicateWarnings.length > 0 && (
              <div className="mt-3 rounded-xl border-2 border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950">
                <p className="flex items-center gap-1.5 font-bold text-rose-800">
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  {lang === "hi"
                    ? "डबल सॉल्ट सुरक्षा चेतावनी (Duplicate Salt Alert)"
                    : "Duplicate Chemical Salt Safety Alert"}
                </p>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 font-medium">
                  {duplicateWarnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            {scanError && (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-900">
                {scanError}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* SCHEDULED REMINDERS LIST */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Pill className="h-5 w-5 text-teal-700" />
            {lang === "hi" ? "आज की दवाइयाँ और अलार्म" : "Today's Medicine Schedule"}
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
            {items.length}{" "}
            {lang === "hi" ? "अलार्म" : items.length === 1 ? "Alarm" : "Alarms"}
          </span>
        </div>

        {/* Suggested meds from current session */}
        {suggestedMeds.length > 0 && (
          <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/50 p-3">
            <p className="text-[11px] font-bold text-teal-900">
              {lang === "hi"
                ? "रिपोर्ट/बात से मिली दवाइयाँ (1-क्लिक में जोड़ें):"
                : "From current intake (Tap to add):"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedMeds.map((med, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    persist([
                      {
                        id: `${Date.now()}-${idx}`,
                        name: med,
                        slot: "morning",
                        time: "08:00",
                        takenToday: false,
                      },
                      ...items,
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {med}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 space-y-3">
          {items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-sm text-slate-500">
              {lang === "hi"
                ? "ऊपर पर्चा अपलोड करें—AI खुद सारी दवाइयाँ और समय जोड़ देगा।"
                : "Upload a prescription above—AI will auto-fill your medicine schedule."}
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition ${
                  item.takenToday
                    ? "border-emerald-200 bg-emerald-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      persist(
                        items.map((it) =>
                          it.id === item.id
                            ? { ...it, takenToday: !it.takenToday }
                            : it
                        )
                      )
                    }
                    className="flex flex-1 items-start gap-3 text-left"
                  >
                    {item.takenToday ? (
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-6 w-6 shrink-0 text-slate-400" />
                    )}
                    <div>
                      <p
                        className={`text-base font-bold ${
                          item.takenToday
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {item.name}
                        {item.dosage ? ` — ${item.dosage}` : ""}
                      </p>
                      {item.genericSalt && (
                        <p className="mt-0.5 text-[11px] font-semibold text-teal-800">
                          {lang === "hi" ? "Generic Salt:" : "Generic Salt:"}{" "}
                          <span className="font-mono">{item.genericSalt}</span>
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span className="rounded-md bg-teal-50 px-2 py-0.5 font-semibold text-teal-800 border border-teal-200">
                          {SLOT_LABELS[lang][item.slot]}
                        </span>
                        {item.meal && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium">
                            {MEAL_LABELS[lang][item.meal]}
                          </span>
                        )}
                        {item.duration && (
                          <span className="text-slate-500">• {item.duration}</span>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-mono font-bold text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-teal-700" />
                      <input
                        type="time"
                        value={item.time}
                        onChange={(e) =>
                          persist(
                            items.map((it) =>
                              it.id === item.id
                                ? { ...it, time: e.target.value }
                                : it
                            )
                          )
                        }
                        className="bg-transparent focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => triggerAlarm(item)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {lang === "hi" ? "सुनें" : "Speak"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        persist(items.filter((it) => it.id !== item.id))
                      }
                      aria-label="Delete"
                      className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {item.unclearWarning && (
                  <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 border border-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    {lang === "hi" && /[a-zA-Z]{4,}/.test(item.unclearWarning)
                      ? "लिखावट थोड़ी अस्पष्ट है — कृपया डॉक्टर या केमिस्ट से सटीक नाम और डोज़ कन्फर्म करें।"
                      : item.unclearWarning}
                  </p>
                )}
              </div>
            ))
          )}
        </div>

        {/* Compact Manual Fallback */}
        <form
          onSubmit={handleAddManual}
          className="mt-5 grid gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-12"
        >
          <input
            type="text"
            value={medName}
            onChange={(e) => setMedName(e.target.value)}
            placeholder={
              lang === "hi"
                ? "या हाथ से दवाई जोड़ें (जैसे: Telma 40)"
                : "Or add manually (e.g., Telma 40)"
            }
            className="min-h-[44px] rounded-xl border border-slate-300 px-3 text-xs sm:text-sm sm:col-span-6 focus:border-teal-600 focus:outline-none"
          />
          <select
            value={slot}
            onChange={(e) =>
              setSlot(e.target.value as "morning" | "afternoon" | "night")
            }
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm sm:col-span-4"
          >
            <option value="morning">{SLOT_LABELS[lang].morning} (08:00)</option>
            <option value="afternoon">{SLOT_LABELS[lang].afternoon} (13:00)</option>
            <option value="night">{SLOT_LABELS[lang].night} (21:00)</option>
          </select>
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-slate-900 px-4 text-xs sm:text-sm font-bold text-white hover:bg-slate-800 sm:col-span-2"
          >
            <Plus className="h-4 w-4" />
            {lang === "hi" ? "जोड़ें" : "Add"}
          </button>
        </form>
      </div>
    </div>
  );
}
