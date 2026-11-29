/**
 * @file Server-only Groq chat-completions client for AI-personalised plans.
 * Uses an AbortController timeout, one transient retry, and strict Zod
 * validation; any failure returns null so callers fall back to rules.
 */
import { GROQ_CONFIG } from './constants';
import { isTimeoutOrAbort } from './errors';
import { buildUserPrompt, SYSTEM_PROMPT } from './prompts';
import { planSchema, type AirQualityData, type Plan, type Profile } from './schemas';

const LOG_PREFIX = '[llm]';
const MAX_ATTEMPTS = 2;

/** Minimal shape of an OpenAI-compatible chat-completions response. */
interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}

function describeError(err: unknown): string {
  if (isTimeoutOrAbort(err)) return 'request timed out';
  if (err instanceof SyntaxError) return 'response was not valid JSON';
  return err instanceof Error ? err.message : String(err);
}

async function fetchCompletionOnce(apiKey: string, userPrompt: string): Promise<Response> {
  return fetch(GROQ_CONFIG.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || GROQ_CONFIG.defaultModel,
      temperature: GROQ_CONFIG.temperature,
      max_tokens: GROQ_CONFIG.maxTokens,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(GROQ_CONFIG.timeoutMs),
  });
}

async function requestCompletion(apiKey: string, userPrompt: string): Promise<string | null> {
  let res!: Response;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      res = await fetchCompletionOnce(apiKey, userPrompt);
      if (res.ok || res.status < 500 || attempt === MAX_ATTEMPTS) break;
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) throw err;
    }
  }

  if (!res.ok) throw new Error(`Groq API error: ${res.status}`);

  const data = (await res.json()) as ChatCompletionResponse;
  return data.choices?.[0]?.message?.content || null;
}

/**
 * Generates an AI-personalised plan with Groq. Never throws: any failure
 * (no key, HTTP error, timeout, invalid JSON, schema mismatch) returns null
 * so the caller can fall back to the deterministic rule engine.
 *
 * @param aqiData - Server-fetched air quality data (never client-supplied)
 * @param profile - Validated household profile
 * @param locationName - Sanitised place name
 * @returns A schema-validated plan, or null
 */
export async function generateAiPlan(
  aqiData: AirQualityData,
  profile: Profile,
  locationName: string,
): Promise<Plan | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.info(`${LOG_PREFIX} GROQ_API_KEY not set — using rule-based plan`);
    return null;
  }

  try {
    const content = await requestCompletion(
      apiKey,
      buildUserPrompt(aqiData, profile, locationName),
    );
    if (!content) {
      console.error(`${LOG_PREFIX} Empty completion from Groq`);
      return null;
    }

    const validated = planSchema.safeParse(JSON.parse(content));
    if (!validated.success) {
      console.error(`${LOG_PREFIX} Plan failed schema validation`);
      return null;
    }
    return validated.data;
  } catch (err) {
    console.error(`${LOG_PREFIX} AI generation failed: ${describeError(err)}`);
    return null;
  }
}
