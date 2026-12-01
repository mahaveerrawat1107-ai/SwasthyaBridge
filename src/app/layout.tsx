import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SwasthyaBridge — Multilingual Clinical Intake & Doctor Handoff",
  description:
    "Pre-consultation multilingual voice-to-structured clinical handoff assistant powered by Google Gemini API.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
