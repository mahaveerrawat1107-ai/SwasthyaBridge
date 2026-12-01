import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Part } from "@google/genai";
import { CLINICAL_INTAKE_SYSTEM_INSTRUCTION } from "@/lib/prompts";
import { HandoffSchema, handoffResponseJsonSchema } from "@/lib/schema";

const MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
] as const;
const PER_MODEL_TIMEOUT_MS = 12000;
const MAX_TOTAL_BYTES = 4 * 1024 * 1024; // 4 MB cap for Vercel serverless functions

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured. Add it to .env.local (local) or Vercel Environment Variables.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const textInput = (formData.get("text") as string | null)?.trim() || "";
    const previousContext = (formData.get("previousContext") as string | null)?.trim() || "";
    const audioFile = formData.get("audio") as File | null;

    // Support both `reports` (images/PDFs) and legacy `image` field
    const reportFiles: File[] = [];
    for (const entry of formData.getAll("reports")) {
      if (entry instanceof File && entry.size > 0) reportFiles.push(entry);
    }
    const legacyImage = formData.get("image");
    if (legacyImage instanceof File && legacyImage.size > 0) {
      reportFiles.push(legacyImage);
    }

    const hasAudio = Boolean(audioFile && audioFile.size > 0);
    const hasReports = reportFiles.length > 0;

    if (!textInput && !hasAudio && !hasReports) {
      return NextResponse.json(
        { error: "Please record voice, attach a past report, or enter patient notes." },
        { status: 400 }
      );
    }

    let totalBytes = audioFile ? audioFile.size : 0;
    for (const file of reportFiles) {
      totalBytes += file.size;
    }

    if (totalBytes > MAX_TOTAL_BYTES) {
      return NextResponse.json(
        {
          error:
            "Uploaded audio/reports exceed 4 MB total. Please use smaller files or shorter recordings.",
        },
        { status: 413 }
      );
    }

    const parts: Part[] = [];

    if (audioFile && audioFile.size > 0) {
      if (audioFile.size < 800) {
        return NextResponse.json(
          { error: "Audio recording is too short or empty. Please speak for at least 2 seconds." },
          { status: 400 }
        );
      }
      const audioBuffer = Buffer.from(await audioFile.arrayBuffer());
      const cleanMime = (audioFile.type || "audio/webm").split(";")[0].trim();
      parts.push({
        inlineData: {
          mimeType: cleanMime || "audio/webm",
          data: audioBuffer.toString("base64"),
        },
      });
    }

    for (const file of reportFiles) {
      const fileBuffer = Buffer.from(await file.arrayBuffer());
      parts.push({
        inlineData: {
          mimeType: file.type || "application/octet-stream",
          data: fileBuffer.toString("base64"),
        },
      });
    }

    const promptSegments: string[] = [];
    if (previousContext) {
      promptSegments.push(
        `Previous Intake Context (merge new patient voice/text reply into this existing intake):\n${previousContext}`
      );
    }
    if (textInput) {
      promptSegments.push(`Patient / Caregiver Statement or Notes:\n"${textInput}"`);
    }
    if (hasReports) {
      promptSegments.push(
        `Note: ${reportFiles.length} past medical report/prescription file(s) are attached. Extract key findings into past_report_findings.`
      );
    }
    promptSegments.push(
      "Analyze all provided audio, past reports/prescriptions, and text inputs, and return the structured clinical handoff JSON."
    );

    parts.push({ text: promptSegments.join("\n\n") });

    const ai = new GoogleGenAI({ apiKey });

    let modelUsed: string = MODEL_CHAIN[0];
    let rawText: string | undefined;
    let lastError: unknown;

    for (const candidateModel of MODEL_CHAIN) {
      modelUsed = candidateModel;
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model: candidateModel,
            contents: [{ role: "user", parts }],
            config: {
              systemInstruction: CLINICAL_INTAKE_SYSTEM_INSTRUCTION,
              responseMimeType: "application/json",
              responseSchema: handoffResponseJsonSchema,
            },
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => {
              const timeoutErr = new Error(`Model ${candidateModel} timed out after 15s`);
              (timeoutErr as { status?: number }).status = 504;
              reject(timeoutErr);
            }, PER_MODEL_TIMEOUT_MS)
          ),
        ]);
        rawText = response.text;
        if (rawText) break;
      } catch (err: unknown) {
        lastError = err;
        const status = (err as { status?: number })?.status;
        // Only try next model on transient availability/timeout/not-found errors
        if (status === 404 || status === 429 || status === 503 || status === 504) {
          continue;
        }
        throw err;
      }
    }

    if (!rawText && lastError) {
      throw lastError;
    }

    if (!rawText) {
      return NextResponse.json(
        { error: "AI returned an empty response. Please try again." },
        { status: 502 }
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: "AI response was not valid JSON. Please try again." },
        { status: 502 }
      );
    }

    const validated = HandoffSchema.safeParse(parsedJson);
    if (!validated.success) {
      return NextResponse.json(
        { error: "AI output failed clinical schema validation. Please retry." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      data: validated.data,
      modelUsed,
    });
  } catch (err: unknown) {
    console.error("Handoff API error:", err);
    const errStatus = (err as { status?: number })?.status;
    const message =
      err instanceof Error ? err.message : "Unexpected error processing clinical intake.";
    return NextResponse.json(
      { error: message },
      { status: errStatus && errStatus >= 400 && errStatus < 600 ? errStatus : 500 }
    );
  }
}
