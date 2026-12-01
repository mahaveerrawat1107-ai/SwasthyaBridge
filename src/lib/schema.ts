import { z } from "zod";

export const HandoffSchema = z.object({
  is_valid_intake: z
    .boolean()
    .describe("True if the input contains health/symptom/clinical intake information; false otherwise."),
  detected_language: z
    .enum(["hindi", "hinglish", "english", "other"])
    .describe("Primary language spoken or written by the patient/caregiver."),
  urgency_level: z
    .enum(["routine", "prompt_review", "urgent_review"])
    .describe("Non-diagnostic triage priority based strictly on stated red-flag symptoms."),
  urgency_reason: z
    .string()
    .describe("Brief explanation of the urgency level based solely on stated symptoms."),
  confidence_level: z
    .enum(["high", "medium", "low"])
    .describe("Confidence in capturing the patient statement accurately based on audio/text/report clarity."),
  doctor_handoff: z.object({
    chief_complaint: z
      .string()
      .describe("Concise primary reason for the visit in professional English."),
    symptom_timeline: z
      .string()
      .describe("Onset, duration, progression, and severity as stated by the patient."),
    reported_symptoms: z
      .array(z.string())
      .describe("List of symptoms explicitly reported by the patient."),
    past_report_findings: z
      .array(z.string())
      .describe("Key facts, lab values, or prior diagnoses/medications visibly read from uploaded past reports or prescriptions."),
    medications_and_history: z
      .array(z.string())
      .describe("Current medications, dosages, or past conditions explicitly mentioned or legible on an attached report."),
    allergies: z
      .string()
      .describe("Stated allergies, or 'Not mentioned by patient' if omitted."),
    missing_information: z
      .array(z.string())
      .describe("Critical intake details NOT mentioned by the patient that the doctor or assistant should verify."),
    suggested_followup_questions: z
      .array(z.string())
      .describe("3 to 5 targeted, non-diagnostic follow-up questions for the doctor to ask."),
  }),
  clarification_questions_for_patient: z
    .array(z.string())
    .describe("1 to 3 simple, polite questions in the patient's language (Hindi/Hinglish/English) to clarify missing or confusing details."),
  patient_recap: z.object({
    language_label: z
      .string()
      .describe("Language of the patient recap, e.g., 'Hindi' or 'English'."),
    summary_text: z
      .string()
      .describe("Simple, respectful, jargon-free recap of what was captured so the patient can listen/read and confirm accuracy."),
  }),
  uncertainties_and_audio_notes: z
    .array(z.string())
    .describe("Notes on unclear audio, background noise, blurry report text, or non-medical input."),
  safety_disclaimer: z
    .string()
    .describe("Standard non-diagnostic clinical intake disclaimer."),
});

export type HandoffResult = z.infer<typeof HandoffSchema>;

/**
 * Standard JSON Schema passed to Gemini `responseSchema` so output
 * strictly matches HandoffSchema across SDK/Zod versions.
 */
export const handoffResponseJsonSchema = {
  type: "object",
  properties: {
    is_valid_intake: { type: "boolean" },
    detected_language: {
      type: "string",
      enum: ["hindi", "hinglish", "english", "other"],
    },
    urgency_level: {
      type: "string",
      enum: ["routine", "prompt_review", "urgent_review"],
    },
    urgency_reason: { type: "string" },
    confidence_level: {
      type: "string",
      enum: ["high", "medium", "low"],
    },
    doctor_handoff: {
      type: "object",
      properties: {
        chief_complaint: { type: "string" },
        symptom_timeline: { type: "string" },
        reported_symptoms: {
          type: "array",
          items: { type: "string" },
        },
        past_report_findings: {
          type: "array",
          items: { type: "string" },
        },
        medications_and_history: {
          type: "array",
          items: { type: "string" },
        },
        allergies: { type: "string" },
        missing_information: {
          type: "array",
          items: { type: "string" },
        },
        suggested_followup_questions: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: [
        "chief_complaint",
        "symptom_timeline",
        "reported_symptoms",
        "past_report_findings",
        "medications_and_history",
        "allergies",
        "missing_information",
        "suggested_followup_questions",
      ],
    },
    clarification_questions_for_patient: {
      type: "array",
      items: { type: "string" },
    },
    patient_recap: {
      type: "object",
      properties: {
        language_label: { type: "string" },
        summary_text: { type: "string" },
      },
      required: ["language_label", "summary_text"],
    },
    uncertainties_and_audio_notes: {
      type: "array",
      items: { type: "string" },
    },
    safety_disclaimer: { type: "string" },
  },
  required: [
    "is_valid_intake",
    "detected_language",
    "urgency_level",
    "urgency_reason",
    "confidence_level",
    "doctor_handoff",
    "clarification_questions_for_patient",
    "patient_recap",
    "uncertainties_and_audio_notes",
    "safety_disclaimer",
  ],
} as const;
