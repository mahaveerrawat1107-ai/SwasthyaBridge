import { GoogleGenAI, Part } from "@google/genai";

export const MODEL_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
] as const;

const PER_MODEL_TIMEOUT_MS = 15000;

/**
 * Strips accidental markdown code fences if a model wraps JSON output.
 */
export function parseSafeJson(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Calls Gemini across the resilient fallback chain with per-model timeouts.
 */
export async function generateStructuredJson(opts: {
  apiKey: string;
  parts: Part[];
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<{ rawText: string; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey: opts.apiKey });
  let lastError: unknown;

  for (const candidateModel of MODEL_CHAIN) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: candidateModel,
          contents: [{ role: "user", parts: opts.parts }],
          config: {
            systemInstruction: opts.systemInstruction,
            responseMimeType: "application/json",
            responseSchema: opts.responseSchema,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => {
            const timeoutErr = new Error(
              `Model ${candidateModel} timed out after 15s`
            );
            (timeoutErr as { status?: number }).status = 504;
            reject(timeoutErr);
          }, PER_MODEL_TIMEOUT_MS)
        ),
      ]);

      if (response.text) {
        return { rawText: response.text, modelUsed: candidateModel };
      }
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status === 404 || status === 429 || status === 503 || status === 504) {
        continue;
      }
      throw err;
    }
  }

  if (lastError) throw lastError;
  throw new Error("AI returned an empty response.");
}
