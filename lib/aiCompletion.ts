import { GenerationConfig, GoogleGenerativeAI } from "@google/generative-ai";
import groqClient from "@/lib/groq";
import { withGroqRetries } from "@/lib/groqRetry";

const GROQ_MODEL = "llama-3.3-70b-versatile";

/**
 * Gemini 3.x Flash is a "thinking" model that spends output tokens on internal
 * reasoning before answering. For JSON extraction / writing tasks we don't need
 * heavy reasoning, so we cap it at the lowest level to avoid burning the
 * maxOutputTokens budget on thoughts (which caused truncated JSON responses).
 * Not part of the SDK's typed GenerationConfig, but forwarded to the REST API.
 */
const GEMINI_THINKING_CONFIG = {
  thinkingConfig: { thinkingLevel: "low" },
} as unknown as Partial<GenerationConfig>;

function hasGroqKey(): boolean {
  return !!process.env.GROQ_API_KEY?.trim();
}

function hasGeminiKey(): boolean {
  return !!process.env.GEMINI_API_KEY?.trim();
}

function resolvedGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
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
      ...GEMINI_THINKING_CONFIG,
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
      ...GEMINI_THINKING_CONFIG,
    },
  });
  const result = await model.generateContent(user);
  return result.response.text()?.trim() ?? "";
}

/**
 * JSON-object completion: Gemini first (1M context handles large JDs), then
 * Groq as fallback if Gemini fails or is not configured.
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

  if (hasGeminiKey()) {
    try {
      return await geminiJson(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    } catch (e) {
      console.warn(
        "[ai] Gemini JSON completion failed, attempting Groq fallback:",
        e,
      );
      if (!hasGroqKey()) throw e;
      return await groqJson(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    }
  }

  return await groqJson(
    params.system,
    params.user,
    maxTokens,
    temperature,
  );
}

/**
 * Plain-text completion: Gemini first, then Groq fallback.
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

  if (hasGeminiKey()) {
    try {
      return await geminiPlain(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    } catch (e) {
      console.warn(
        "[ai] Gemini text completion failed, attempting Groq fallback:",
        e,
      );
      if (!hasGroqKey()) throw e;
      return await groqPlain(
        params.system,
        params.user,
        maxTokens,
        temperature,
      );
    }
  }

  return await groqPlain(
    params.system,
    params.user,
    maxTokens,
    temperature,
  );
}
