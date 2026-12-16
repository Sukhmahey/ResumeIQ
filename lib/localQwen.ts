import { z } from "zod";

const completionResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string(),
        }),
      }),
    )
    .min(1),
});

const ollamaResponseSchema = z.object({
  message: z.object({
    content: z.string(),
  }),
});

export interface LocalQwenMessage {
  role: string;
  content: string;
}

export type LocalQwenResult =
  | { ok: true; content: string; model: string }
  | { ok: false; status: number; error: string };

export async function callLocalQwen({
  messages,
  numPredict,
  temperature = 0.2,
}: {
  messages: LocalQwenMessage[];
  numPredict: number;
  temperature?: number;
}): Promise<LocalQwenResult> {
  const configuredBaseUrl = process.env.QWEN_API_BASE_URL?.trim();
  if (!configuredBaseUrl) {
    return {
      ok: false,
      status: 503,
      error: "Local Qwen is not configured. Set QWEN_API_BASE_URL.",
    };
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(configuredBaseUrl);
  } catch {
    return {
      ok: false,
      status: 503,
      error: "QWEN_API_BASE_URL must be a valid HTTP or HTTPS URL.",
    };
  }
  if (baseUrl.protocol !== "http:" && baseUrl.protocol !== "https:") {
    return {
      ok: false,
      status: 503,
      error: "QWEN_API_BASE_URL must use HTTP or HTTPS.",
    };
  }

  const usesOllamaNativeApi = baseUrl.port === "11434";
  const endpoint = usesOllamaNativeApi
    ? `${baseUrl.origin}/api/chat`
    : `${configuredBaseUrl.replace(/\/+$/, "")}/chat/completions`;
  const apiKey = process.env.QWEN_API_KEY?.trim();
  const model =
    process.env.QWEN_MODEL?.trim() ||
    (usesOllamaNativeApi ? "qwen3:4b" : "Qwen/Qwen3-4B-Instruct-2507");

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(!usesOllamaNativeApi && apiKey
          ? { Authorization: `Bearer ${apiKey}` }
          : {}),
      },
      body: JSON.stringify(
        usesOllamaNativeApi
          ? {
              model,
              messages,
              think: false,
              stream: false,
              format: "json",
              options: { temperature, num_predict: numPredict },
            }
          : {
              model,
              messages,
              temperature,
              max_tokens: numPredict,
              chat_template_kwargs: { enable_thinking: false },
            },
      ),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    console.error("Unable to reach the configured Qwen endpoint.", error);
    return {
      ok: false,
      status: 502,
      error:
        error instanceof Error && error.name === "TimeoutError"
          ? "Local Qwen timed out. Please try again."
          : "Unable to reach the configured Qwen endpoint.",
    };
  }

  if (!upstreamResponse.ok) {
    console.error(`Qwen endpoint returned HTTP ${upstreamResponse.status}.`);
    return {
      ok: false,
      status: 502,
      error:
        upstreamResponse.status === 401
          ? "The Qwen endpoint rejected its API key. Check QWEN_API_KEY."
          : `Local Qwen failed with status ${upstreamResponse.status}.`,
    };
  }

  let completionBody: unknown;
  try {
    completionBody = await upstreamResponse.json();
  } catch (error) {
    console.error("Qwen endpoint returned an invalid JSON response.", error);
    return {
      ok: false,
      status: 502,
      error: "Qwen endpoint returned an invalid response.",
    };
  }

  if (usesOllamaNativeApi) {
    const completion = ollamaResponseSchema.safeParse(completionBody);
    if (!completion.success || !completion.data.message.content.trim()) {
      console.error("Ollama response did not contain a chat message.");
      return {
        ok: false,
        status: 502,
        error: "Qwen endpoint returned an unsupported response.",
      };
    }
    return { ok: true, content: completion.data.message.content, model };
  }

  const completion = completionResponseSchema.safeParse(completionBody);
  if (!completion.success || !completion.data.choices[0].message.content.trim()) {
    console.error("Qwen response did not contain a chat completion.");
    return {
      ok: false,
      status: 502,
      error: "Qwen endpoint returned an unsupported response.",
    };
  }

  return {
    ok: true,
    content: completion.data.choices[0].message.content,
    model,
  };
}
