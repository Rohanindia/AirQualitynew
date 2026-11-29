import { GROQ_CONFIG } from './constants';
import { isTimeoutOrAbort } from './errors';
import { buildUserPrompt, SYSTEM_PROMPT } from './prompts';
import { planSchema, type AirQualityData, type Plan, type Profile } from './schemas';

const LOG_PREFIX = '[llm]';

/** Minimal shape of an OpenAI-compatible chat-completions response. */
interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}

function describeError(err: unknown): string {
  if (isTimeoutOrAbort(err)) return 'request timed out';
  if (err instanceof SyntaxError) return 'response was not valid JSON';
  return err instanceof Error ? err.message : String(err);
}

async function requestCompletion(apiKey: string, userPrompt: string): Promise<string | null> {
  const res = await fetch(GROQ_CONFIG.url, {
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
