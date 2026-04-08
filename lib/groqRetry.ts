import { APIError } from "groq-sdk";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Parse Retry-After as seconds (Groq may send this on 429). */
function retryAfterMsFromHeaders(headers: Headers | undefined): number | undefined {
  if (!headers) return undefined;
  const raw = headers.get("retry-after");
  if (!raw) return undefined;
  const seconds = parseInt(raw.trim(), 10);
  if (!Number.isFinite(seconds) || seconds < 0) return undefined;
  return Math.min(seconds * 1000, 120_000);
}

const DEFAULT_MAX_RETRIES = 5;

/**
 * Retries Groq calls on 429 / 503 with Retry-After or exponential backoff.
 * Analysis runs several LLM calls in a row; this avoids failing the whole run on brief limits.
 */
export async function withGroqRetries<T>(
  fn: () => Promise<T>,
  options?: { maxRetries?: number },
): Promise<T> {
  const maxRetries = options?.maxRetries ?? DEFAULT_MAX_RETRIES;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      const status = e instanceof APIError ? e.status : undefined;
      const retryable = status === 429 || status === 503;
      if (!retryable || attempt === maxRetries) {
        throw e;
      }

      const fromHeader =
        e instanceof APIError
          ? retryAfterMsFromHeaders(e.headers as Headers | undefined)
          : undefined;
      const exponential = 1000 * Math.pow(2, attempt);
      const jitter = Math.floor(Math.random() * 400);
      const waitMs = Math.min(
        60_000,
        (fromHeader ?? exponential) + jitter,
      );
      await sleep(waitMs);
    }
  }

  throw lastError;
}
