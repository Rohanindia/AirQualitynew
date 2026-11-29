import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GROQ_CONFIG } from '@/lib/constants';
import { generateAiPlan } from '@/lib/llm';
import { baseProfile, jsonResponse, makeAqiData, makePlan } from '../helpers/fixtures';

const fetchMock = vi.fn<typeof fetch>();
const completion = (content: unknown) =>
  jsonResponse({
    choices: [
      { message: { content: typeof content === 'string' ? content : JSON.stringify(content) } },
    ],
  });
const run = () => generateAiPlan(makeAqiData(180), baseProfile, 'Delhi');

describe('generateAiPlan', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('GROQ_API_KEY', 'test-key');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
  });
  afterEach(() => vi.unstubAllEnvs());

  it('returns null without calling the API when no key is set', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    expect(await run()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns a validated plan and sends a JSON-mode request', async () => {
    const plan = makePlan();
    fetchMock.mockResolvedValue(completion(plan));
    expect(await run()).toEqual(plan);

    const [url, init] = fetchMock.mock.calls[0];
    const body = JSON.parse(String(init?.body));
    expect(url).toBe(GROQ_CONFIG.url);
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer test-key');
    expect(body.model).toBe(GROQ_CONFIG.defaultModel);
    expect(body.response_format).toEqual({ type: 'json_object' });
  });

  it('uses GROQ_MODEL when configured', async () => {
    vi.stubEnv('GROQ_MODEL', 'custom-model');
    fetchMock.mockResolvedValue(completion(makePlan()));
    await run();
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body)).model).toBe('custom-model');
  });

  it.each([
    ['an HTTP error', () => jsonResponse({ error: 'bad' }, 500)],
    ['an empty completion', () => jsonResponse({ choices: [] })],
    ['non-JSON content', () => completion('not json')],
    ['a schema mismatch', () => completion({ headline: 'x' })],
  ])('returns null on %s', async (_label, response) => {
    fetchMock.mockResolvedValue(response());
    expect(await run()).toBeNull();
    expect(console.error).toHaveBeenCalled();
  });

  it.each(['TimeoutError', 'AbortError'])('returns null on %s', async name => {
    fetchMock.mockRejectedValue(new DOMException('cancelled', name));
    expect(await run()).toBeNull();
    expect(console.error).toHaveBeenCalledWith('[llm] AI generation failed: request timed out');
  });

  it('logs a clear reason for invalid JSON', async () => {
    fetchMock.mockResolvedValue(completion('{oops'));
    await run();
    expect(console.error).toHaveBeenCalledWith(
      '[llm] AI generation failed: response was not valid JSON',
    );
  });

  it('retries once on a transient 5xx or network failure and succeeds', async () => {
    const plan = makePlan();
    fetchMock.mockRejectedValueOnce(new Error('transient')).mockResolvedValueOnce(completion(plan));
    expect(await run()).toEqual(plan);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns null on unexpected errors, including non-Error values', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));
    expect(await run()).toBeNull();
    fetchMock.mockRejectedValue('weird');
    expect(await run()).toBeNull();
    expect(console.error).toHaveBeenLastCalledWith(expect.stringContaining('weird'));
  });
});
