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
    history_of_present_illness: z
      .string()
      .describe("Detailed clinical narrative summarizing onset, progression, associated symptoms, oral intake, and relevant context in professional English."),
    symptom_timeline: z
      .string()
      .describe("Onset, duration, progression, and severity as stated by the patient."),
    reported_symptoms: z
      .array(z.string())
      .describe("List of symptoms explicitly reported by the patient."),
    red_flags_and_risk_factors: z
      .array(z.string())
      .describe("Key risk factors, chronic conditions, or red-flag screening observations."),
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
    recommended_clinical_focus: z
      .array(z.string())
      .describe("Non-diagnostic clinical exam or vitals checks for the doctor to consider first."),
    suggested_followup_questions: z
      .array(z.string())
      .describe("3 to 5 targeted, non-diagnostic follow-up questions for the doctor to ask."),
  }),
  diet_and_care: z.object({
    foods_to_eat: z
      .array(z.string())
      .describe("3 to 5 safe, gentle Indian home foods & hydration items suitable for the stated symptoms/history."),
    foods_to_avoid: z
      .array(z.string())
      .describe("3 to 5 foods or habits to generally avoid (e.g., excess salt for BP, spicy/oily food for stomach pain, sugary drinks for diabetes)."),
    daily_care_reminders: z
      .array(z.string())
      .describe("2 to 3 short actionable meal/hydration reminder items suitable for daily alerts."),
    doctor_confirm_note: z
      .string()
      .describe("Safety reminder advising the patient to confirm diet restrictions with their doctor."),
  }),
  clarification_questions_for_patient: z
    .array(z.string())
    .describe("1 to 3 conversational, gentle questions in the patient's language (Hindi/Hinglish/English) to clarify missing or confusing details."),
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
        history_of_present_illness: { type: "string" },
        symptom_timeline: { type: "string" },
        reported_symptoms: {
          type: "array",
          items: { type: "string" },
        },
        red_flags_and_risk_factors: {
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
        recommended_clinical_focus: {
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
        "history_of_present_illness",
        "symptom_timeline",
        "reported_symptoms",
        "red_flags_and_risk_factors",
        "past_report_findings",
        "medications_and_history",
        "allergies",
        "missing_information",
        "recommended_clinical_focus",
        "suggested_followup_questions",
      ],
    },
    diet_and_care: {
      type: "object",
      properties: {
        foods_to_eat: { type: "array", items: { type: "string" } },
        foods_to_avoid: { type: "array", items: { type: "string" } },
        daily_care_reminders: { type: "array", items: { type: "string" } },
        doctor_confirm_note: { type: "string" },
      },
      required: [
        "foods_to_eat",
        "foods_to_avoid",
        "daily_care_reminders",
        "doctor_confirm_note",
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
    "diet_and_care",
    "clarification_questions_for_patient",
    "patient_recap",
    "uncertainties_and_audio_notes",
    "safety_disclaimer",
  ],
} as const;
