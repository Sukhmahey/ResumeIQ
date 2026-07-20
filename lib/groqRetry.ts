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

const DEFAULT_MAX_RETRIES = 2;
const MAX_WAIT_MS = 4_000;

/**
 * Retries Groq calls on transient 503s with short backoff.
 *
 * Note: 429 (rate limit / quota) is intentionally NOT retried here. Within a single
 * request we cannot wait out Groq's quota window, and burning time on backoff risks the
 * serverless timeout before the Gemini fallback can run. On 429 we throw immediately so
 * the caller (see lib/aiCompletion.ts) fails over to Gemini right away.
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
      const retryable = status === 503;
      if (!retryable || attempt === maxRetries) {
        throw e;
      }

      const fromHeader =
        e instanceof APIError
          ? retryAfterMsFromHeaders(e.headers as Headers | undefined)
          : undefined;
      const exponential = 500 * Math.pow(2, attempt);
      const jitter = Math.floor(Math.random() * 300);
      const waitMs = Math.min(MAX_WAIT_MS, (fromHeader ?? exponential) + jitter);
      await sleep(waitMs);
    }
  }

  throw lastError;
}
