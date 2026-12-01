import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Part } from "@google/genai";
import { z } from "zod";

const MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
] as const;
const PER_MODEL_TIMEOUT_MS = 12000;
const MAX_FILE_BYTES = 4 * 1024 * 1024;

const ExtractedMedicineSchema = z.object({
  medicine_name: z.string(),
  generic_salt: z.string(),
  dosage: z.string(),
  slots: z.array(z.enum(["morning", "afternoon", "night"])),
  meal_instruction: z.enum(["before_food", "after_food", "anytime"]),
  duration_days: z.string(),
  unclear_warning: z.string().optional(),
});

const ExtractResponseSchema = z.object({
  is_prescription_found: z.boolean(),
  medicines: z.array(ExtractedMedicineSchema),
  duplicate_salt_warnings: z.array(z.string()),
  diet_and_care: z.object({
    foods_to_eat: z.array(z.string()),
    foods_to_avoid: z.array(z.string()),
    daily_care_reminders: z.array(z.string()),
    doctor_confirm_note: z.string(),
  }),
  general_note: z.string(),
});

const extractJsonSchema = {
  type: "object",
  properties: {
    is_prescription_found: { type: "boolean" },
    medicines: {
      type: "array",
      items: {
        type: "object",
        properties: {
          medicine_name: { type: "string" },
          generic_salt: { type: "string" },
          dosage: { type: "string" },
          slots: {
            type: "array",
            items: { type: "string", enum: ["morning", "afternoon", "night"] },
          },
          meal_instruction: {
            type: "string",
            enum: ["before_food", "after_food", "anytime"],
          },
          duration_days: { type: "string" },
          unclear_warning: { type: "string" },
        },
        required: [
          "medicine_name",
          "generic_salt",
          "dosage",
          "slots",
          "meal_instruction",
          "duration_days",
        ],
      },
    },
    duplicate_salt_warnings: {
      type: "array",
      items: { type: "string" },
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
    general_note: { type: "string" },
  },
  required: [
    "is_prescription_found",
    "medicines",
    "duplicate_salt_warnings",
    "diet_and_care",
    "general_note",
  ],
} as const;

const EXTRACT_SYSTEM_INSTRUCTION = `
You are a clinical prescription-reading & safety assistant for SwasthyaBridge.
Your job is ONLY to read the uploaded doctor's prescription or medical report (Image or PDF) and extract:
1. Already-prescribed medicines, their active generic chemical salt (for Jan Aushadhi generic awareness), and their schedules.
2. Duplicate salt safety checks (if two different brand names on the prescription share the same active chemical salt!).
3. Safe Indian Diet & Lifestyle Guidance ("What to Eat / What to Avoid") based on any written doctor advice or general food-medication precautions (e.g., avoid oily/spicy food with gastric meds, avoid excess salt with BP meds, stay hydrated).

STRICT RULES:
1. NEVER invent, prescribe, or suggest new medicines that are not visibly written in the document.
2. NEVER advise stopping a medicine on their own—for duplicate salts, advise confirming with the prescribing doctor or pharmacist.
3. Map common abbreviations accurately:
   - OD / 1-0-0 / Morning / सुबह -> ["morning"]
   - HS / 0-0-1 / Night / Bedtime / रात -> ["night"]
   - BD / 1-0-1 / Twice daily / सुबह-शाम -> ["morning", "night"]
   - TDS / TID / 1-1-1 / Thrice daily -> ["morning", "afternoon", "night"]
   - SOS / As needed -> ["morning"]
4. Check meal instructions: "empty stomach / AC / खाली पेट" -> "before_food"; "PC / after meal / खाने के बाद" -> "after_food"; otherwise "anytime".
5. If handwriting is blurry or partially illegible, include your best reading ONLY if reasonably legible, and put a warning in \`unclear_warning\`.
6. If not a prescription, set \`is_prescription_found\` to false and return \`medicines: []\`.
`.trim();

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured." },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("report") as File | null;
    const lang = (formData.get("lang") as string | null) === "hi" ? "hi" : "en";
    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "Please attach a prescription image or PDF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 4 MB limit. Please upload a smaller image or PDF." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parts: Part[] = [
      {
        inlineData: {
          mimeType: file.type || "image/jpeg",
          data: buffer.toString("base64"),
        },
      },
      {
        text: `Read this medical prescription or report and extract every prescribed medicine with its generic_salt, timing slots, dosage, meal instruction, duration, any duplicate_salt_warnings, and practical diet_and_care (foods_to_eat, foods_to_avoid, daily_care_reminders). Write warnings, duplicate alerts, and diet_and_care in ${
          lang === "hi"
            ? "simple, clear Hindi (Devanagari) mixed with simple terms where helpful"
            : "clear, simple English"
        }.`,
      },
    ];

    const ai = new GoogleGenAI({ apiKey });
    let rawText: string | undefined;
    let modelUsed: string = MODEL_CHAIN[0];
    let lastError: unknown;

    for (const candidateModel of MODEL_CHAIN) {
      modelUsed = candidateModel;
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model: candidateModel,
            contents: [{ role: "user", parts }],
            config: {
              systemInstruction: EXTRACT_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: extractJsonSchema,
            },
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => {
              const err = new Error(`Model ${candidateModel} timed out`);
              (err as { status?: number }).status = 504;
              reject(err);
            }, PER_MODEL_TIMEOUT_MS)
          ),
        ]);
        rawText = response.text;
        if (rawText) break;
      } catch (err: unknown) {
        lastError = err;
        const status = (err as { status?: number })?.status;
        if (status === 404 || status === 429 || status === 503 || status === 504) {
          continue;
        }
        throw err;
      }
    }

    if (!rawText && lastError) throw lastError;
    if (!rawText) {
      return NextResponse.json(
        { error: "AI returned an empty response." },
        { status: 502 }
      );
    }

    const parsed = ExtractResponseSchema.safeParse(JSON.parse(rawText));
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Could not parse prescription structure." },
        { status: 502 }
      );
    }

    return NextResponse.json({ data: parsed.data, modelUsed });
  } catch (err: unknown) {
    console.error("Extract medicines error:", err);
    const errStatus = (err as { status?: number })?.status;
    const message =
      err instanceof Error ? err.message : "Failed to analyze prescription.";
    return NextResponse.json(
      { error: message },
      { status: errStatus && errStatus >= 400 && errStatus < 600 ? errStatus : 500 }
    );
  }
}
