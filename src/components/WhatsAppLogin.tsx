"use client";

import React, { useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface WhatsAppLoginProps {
  lang: "en" | "hi";
  onLangChange: (lang: "en" | "hi") => void;
  onLoginSuccess: (phone: string) => void;
}

export default function WhatsAppLogin({
  lang,
  onLangChange,
  onLoginSuccess,
}: WhatsAppLoginProps) {
  const [phone, setPhone] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 10) {
      setError(
        lang === "hi"
          ? "कृपया 10 अंकों का सही मोबाइल नंबर डालें।"
          : "Please enter a valid 10-digit mobile number."
      );
      return;
    }
    setError(null);
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setGeneratedOtp(code);
    setOtpInput("");
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!generatedOtp) return;
    if (otpInput.trim() !== generatedOtp) {
      setError(
        lang === "hi"
          ? "गलत OTP। कृपया स्क्रीन पर दिखाया गया 4-अंकों का Demo OTP डालें।"
          : "Incorrect OTP. Please enter the 4-digit Demo OTP shown above."
      );
      return;
    }
    const digits = phone.replace(/\D/g, "");
    onLoginSuccess(`+91 ${digits}`);
  };

  const handleQuickDemo = () => {
    onLoginSuccess("+91 9876543210");
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-900 px-4 py-10 text-slate-100">
      <div className="mx-auto w-full max-w-md">
        {/* Top Brand + Language Switch */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-lg">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">SwasthyaBridge</h1>
              <p className="text-xs text-slate-400">
                {lang === "hi"
                  ? "Multilingual OPD Intake & Reminders"
                  : "Multilingual OPD Intake & Reminders"}
              </p>
            </div>
          </div>

          <div className="flex rounded-xl bg-slate-800 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => onLangChange("en")}
              className={`rounded-lg px-2.5 py-1 transition ${
                lang === "en" ? "bg-teal-600 text-white" : "text-slate-400"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLangChange("hi")}
              className={`rounded-lg px-2.5 py-1 transition ${
                lang === "hi" ? "bg-teal-600 text-white" : "text-slate-400"
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>

        {/* Main Login Card */}
        <div className="rounded-3xl border border-slate-800 bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
              <MessageCircle className="h-3.5 w-3.5" />
              {lang === "hi" ? "WhatsApp OTP लॉगिन" : "WhatsApp OTP Login"}
            </span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              Demo OTP Mode
            </span>
          </div>

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            {lang === "hi"
              ? "अपने WhatsApp नंबर से लॉगिन करें"
              : "Sign in with your WhatsApp Number"}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {lang === "hi"
              ? "आपकी दवाइयों के रिमाइंडर और अलार्म आपके इसी नंबर से जुड़े रहेंगे।"
              : "Your medicine reminders and daily alarms are saved to your patient number."}
          </p>

          {/* Simulated WhatsApp OTP Banner */}
          {generatedOtp && (
            <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {lang === "hi"
                    ? `WhatsApp Demo OTP: ${generatedOtp}`
                    : `WhatsApp Demo OTP: ${generatedOtp}`}
                </span>
                <button
                  type="button"
                  onClick={() => setOtpInput(generatedOtp)}
                  className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                >
                  {lang === "hi" ? "Auto-fill OTP" : "Auto-fill OTP"}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-emerald-800">
                {lang === "hi"
                  ? "(डेमो मोड: असली SMS नहीं भेजा गया है)"
                  : "(Simulated demo OTP — no real WhatsApp message sent)"}
              </p>
            </div>
          )}

          {!generatedOtp ? (
            <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="wa-phone"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-500"
                >
                  {lang === "hi" ? "WhatsApp मोबाइल नंबर" : "WhatsApp Mobile Number"}
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 focus-within:border-teal-600 focus-within:bg-white focus-within:ring-1 focus-within:ring-teal-600">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span className="ml-2 border-r border-slate-300 pr-2.5 text-sm font-bold text-slate-700">
                    +91
                  </span>
                  <input
                    id="wa-phone"
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="9876543210"
                    className="min-h-[48px] w-full bg-transparent px-3 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:from-teal-700 hover:to-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                {lang === "hi" ? "WhatsApp OTP भेजें" : "Send WhatsApp OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="wa-otp"
                  className="block text-xs font-bold uppercase tracking-wide text-slate-500"
                >
                  {lang === "hi" ? "4-अंकों का OTP डालें" : "Enter 4-Digit OTP"}
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 focus-within:border-teal-600 focus-within:bg-white">
                  <KeyRound className="h-4 w-4 text-slate-400" />
                  <input
                    id="wa-otp"
                    type="text"
                    maxLength={4}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="1234"
                    className="min-h-[48px] w-full bg-transparent px-3 font-mono text-lg font-bold tracking-widest text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:from-teal-700 hover:to-emerald-700"
              >
                <ArrowRight className="h-4 w-4" />
                {lang === "hi" ? "वेरीफाई करें और आगे बढ़ें" : "Verify & Enter SwasthyaBridge"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setGeneratedOtp(null);
                  setError(null);
                }}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                {lang === "hi" ? "नंबर बदलें" : "Change phone number"}
              </button>
            </form>
          )}

          {/* Quick Demo Bypass for Judges */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleQuickDemo}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-teal-700" />
              {lang === "hi"
                ? "1-क्लिक जज डेमो लॉगिन (+91 9876543210)"
                : "1-Click Judge Demo Login (+91 9876543210)"}
            </button>
          </div>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          {lang === "hi"
            ? "Non-Diagnostic Clinical Intake • Powered by Google Gemini API"
            : "Non-Diagnostic Clinical Intake • Powered by Google Gemini API"}
        </p>
      </div>
    </div>
  );
}
