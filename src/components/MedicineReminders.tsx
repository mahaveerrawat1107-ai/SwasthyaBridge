"use client";

import React, { useEffect, useState } from "react";
import {
  Bell,
  CheckCircle2,
  Circle,
  Pill,
  Plus,
  Trash2,
  Volume2,
  ArrowLeft,
} from "lucide-react";

export interface ReminderItem {
  id: string;
  name: string;
  slot: "morning" | "afternoon" | "night";
  takenToday: boolean;
}

interface MedicineRemindersProps {
  lang: "en" | "hi";
  suggestedMeds: string[];
  onBack: () => void;
}

const STORAGE_KEY = "swasthyabridge_reminders_v1";

const SLOT_LABELS = {
  en: {
    morning: "Morning (8:00 AM)",
    afternoon: "Afternoon (1:00 PM)",
    night: "Night (9:00 PM)",
  },
  hi: {
    morning: "सुबह (8:00 AM)",
    afternoon: "दोपहर (1:00 PM)",
    night: "रात (9:00 PM)",
  },
};

export default function MedicineReminders({
  lang,
  suggestedMeds,
  onBack,
}: MedicineRemindersProps) {
  const [items, setItems] = useState<ReminderItem[]>([]);
  const [medName, setMedName] = useState("");
  const [slot, setSlot] = useState<"morning" | "afternoon" | "night">("morning");
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persist = (next: ReminderItem[]) => {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = medName.trim();
    if (!trimmed) return;
    const newItem: ReminderItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      slot,
      takenToday: false,
    };
    persist([newItem, ...items]);
    setMedName("");
  };

  const handleQuickImport = (med: string) => {
    const newItem: ReminderItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: med,
      slot: "morning",
      takenToday: false,
    };
    persist([newItem, ...items]);
  };

  const toggleTaken = (id: string) => {
    persist(
      items.map((item) =>
        item.id === id ? { ...item, takenToday: !item.takenToday } : item
      )
    );
  };

  const removeItem = (id: string) => {
    persist(items.filter((item) => item.id !== id));
  };

  const speakReminder = (item: ReminderItem) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text =
      lang === "hi"
        ? `दवाई लेने का समय हो गया है। कृपया ${item.name} लें।`
        : `Time to take your medicine: ${item.name}.`;
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const hiVoice = voices.find((v) => v.lang.toLowerCase().includes("hi"));
    if (lang === "hi" && hiVoice) {
      utterance.voice = hiVoice;
      utterance.lang = "hi-IN";
    } else {
      utterance.lang = lang === "hi" ? "hi-IN" : "en-IN";
    }
    window.speechSynthesis.speak(utterance);

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("SwasthyaBridge Medicine Reminder", { body: text });
    }
  };

  const enableNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifyStatus(
        lang === "hi"
          ? "इस ब्राउज़र में नोटिफिकेशन सपोर्ट नहीं है।"
          : "Notifications are not supported in this browser."
      );
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setNotifyStatus(
        lang === "hi"
          ? "नोटिफिकेशन चालू हो गया है!"
          : "Browser notifications enabled!"
      );
    } else {
      setNotifyStatus(
        lang === "hi"
          ? "नोटिफिकेशन की अनुमति नहीं मिली, लेकिन आवाज़ रिमाइंडर काम करेगा।"
          : "Notification permission declined, voice alerts still work."
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          {lang === "hi" ? "वापस जाएं (Back)" : "Back to Intake"}
        </button>

        <button
          type="button"
          onClick={enableNotifications}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
        >
          <Bell className="h-4 w-4" />
          {lang === "hi" ? "अलर्ट चालू करें" : "Enable Alerts"}
        </button>
      </div>

      {notifyStatus && (
        <p className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-medium text-teal-900">
          {notifyStatus}
        </p>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Pill className="h-5 w-5 text-teal-700" />
          {lang === "hi" ? "दवाई रिमाइंडर (Medicine Reminders)" : "Medicine Reminders"}
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          {lang === "hi"
            ? "मरीज़ की रोज़ की दवाइयाँ जोड़ें और आवाज़ में रिमाइंडर सुनें।"
            : "Add daily medicines and test voice reminders for the patient."}
        </p>

        {/* Suggested meds from current session */}
        {suggestedMeds.length > 0 && (
          <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/50 p-3.5">
            <p className="text-xs font-semibold text-teal-900">
              {lang === "hi"
                ? "रिपोर्ट/बात से मिली दवाइयाँ (1-क्लिक में जोड़ें):"
                : "Detected from intake/report (Tap to add):"}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedMeds.map((med, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleQuickImport(med)}
                  className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {med}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Add Medicine Form */}
        <form onSubmit={handleAdd} className="mt-4 grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={medName}
            onChange={(e) => setMedName(e.target.value)}
            placeholder={
              lang === "hi"
                ? "दवाई का नाम (जैसे: Telma 40)"
                : "Medicine name (e.g., Telma 40)"
            }
            className="min-h-[48px] rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600 sm:col-span-6"
          />
          <select
            value={slot}
            onChange={(e) =>
              setSlot(e.target.value as "morning" | "afternoon" | "night")
            }
            className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-teal-600 focus:outline-none sm:col-span-4"
          >
            <option value="morning">{SLOT_LABELS[lang].morning}</option>
            <option value="afternoon">{SLOT_LABELS[lang].afternoon}</option>
            <option value="night">{SLOT_LABELS[lang].night}</option>
          </select>
          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white transition hover:bg-teal-800 sm:col-span-2"
          >
            <Plus className="h-4 w-4" />
            {lang === "hi" ? "जोड़ें" : "Add"}
          </button>
        </form>

        {/* Reminder List */}
        <div className="mt-5 space-y-2.5">
          {items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-sm text-slate-500">
              {lang === "hi"
                ? "अभी कोई दवाई नहीं जोड़ी गई है।"
                : "No medicines added yet."}
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                  item.takenToday
                    ? "border-emerald-200 bg-emerald-50/50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleTaken(item.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  {item.takenToday ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-6 w-6 shrink-0 text-slate-400" />
                  )}
                  <div>
                    <p
                      className={`text-base font-semibold ${
                        item.takenToday
                          ? "line-through text-slate-400"
                          : "text-slate-900"
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {SLOT_LABELS[lang][item.slot]}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakReminder(item)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                  >
                    <Volume2 className="h-4 w-4" />
                    {lang === "hi" ? "सुनें" : "Voice Alert"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Delete reminder"
                    className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
