import { GoogleGenerativeAI } from "@google/generative-ai";
import groqClient from "@/lib/groq";
import { withGroqRetries } from "@/lib/groqRetry";

const GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

function hasGroqKey(): boolean {
  return !!process.env.GROQ_API_KEY?.trim();
}

function hasGeminiKey(): boolean {
  return !!process.env.GEMINI_API_KEY?.trim();
}

function resolvedGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
}

/** True if at least one provider can be used. */
export function hasAiProviderConfigured(): boolean {
  return hasGroqKey() || hasGeminiKey();
}

async function groqJson(
  system: string,
  user: string,
  maxTokens: number,
  temperature: number,
): Promise<string> {
  const completion = await withGroqRetries(() =>
    groqClient.chat.completions.create({
      model: GROQ_MODEL,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  );
  return completion.choices[0].message.content ?? "{}";
}

async function groqPlain(
  system: string,
  user: string,
  maxTokens: number,
  temperature: number,
): Promise<string> {
  const completion = await withGroqRetries(() =>
    groqClient.chat.completions.create({
      model: GROQ_MODEL,
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  );
  return completion.choices[0].message.content?.trim() ?? "";
}

async function geminiJson(
  system: string,
  user: string,
  maxTokens: number,
  temperature: number,
): Promise<string> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set");

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: resolvedGeminiModel(),
    systemInstruction: system,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
      responseMimeType: "application/json",
    },
  });
  const result = await model.generateContent(user);
  return result.response.text() || "{}";
}

async function geminiPlain(
  system: string,
  user: string,
  maxTokens: number,
  temperature: number,
): Promise<string> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set");

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: resolvedGeminiModel(),
    systemInstruction: system,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
  });
  const result = await model.generateContent(user);
  return result.response.text()?.trim() ?? "";
}

/**
 * JSON-object completion: Groq first (with retries), then Gemini if Groq fails.
 */
export async function completeJsonObject(params: {
  system: string;
  user: string;
  maxOutputTokens?: number;
  temperature?: number;
}): Promise<string> {
  const maxTokens = params.maxOutputTokens ?? 8192;
  const temperature = params.temperature ?? 0.3;

  if (!hasGroqKey() && !hasGeminiKey()) {
    throw new Error(
      "No AI provider configured (set GROQ_API_KEY and/or GEMINI_API_KEY)",
    );
  }

  if (hasGroqKey()) {
    try {
      return await groqJson(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    } catch (e) {
      console.warn(
        "[ai] Groq JSON completion failed, attempting Gemini fallback:",
        e,
      );
      if (!hasGeminiKey()) throw e;
      return await geminiJson(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    }
  }

  return await geminiJson(
    params.system,
    params.user,
    maxTokens,
    temperature,
  );
}

/**
 * Plain-text completion: Groq first, then Gemini fallback.
 */
export async function completePlainText(params: {
  system: string;
  user: string;
  maxOutputTokens?: number;
  temperature?: number;
}): Promise<string> {
  const maxTokens = params.maxOutputTokens ?? 1024;
  const temperature = params.temperature ?? 0.3;

  if (!hasGroqKey() && !hasGeminiKey()) {
    throw new Error(
      "No AI provider configured (set GROQ_API_KEY and/or GEMINI_API_KEY)",
    );
  }

  if (hasGroqKey()) {
    try {
      return await groqPlain(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    } catch (e) {
      console.warn(
        "[ai] Groq text completion failed, attempting Gemini fallback:",
        e,
      );
      if (!hasGeminiKey()) throw e;
      return await geminiPlain(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    }
  }

  return await geminiPlain(
    params.system,
    params.user,
    maxTokens,
    temperature,
  );
}
