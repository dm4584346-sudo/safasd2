import * as SecureStore from 'expo-secure-store';

import type { CoachContext, CoachReply } from './coach';
import { buildGeminiSystemPrompt, buildGeminiUserPrompt, localCoachReply } from './coach';

/**
 * Optional cloud coach. The key belongs to the user, lives only in the
 * platform secure store (Keychain / Keystore), and is never bundled, logged,
 * written to SQLite or sent anywhere except Google's Generative Language API.
 * Without a key every code path falls back to the on-device engine.
 */
const KEY_STORE_ID = 'dotapro.gemini.apiKey';
const MODEL_STORE_ID = 'dotapro.gemini.model';
export const DEFAULT_GEMINI_MODEL = 'gemini-2.0-flash';
export const GEMINI_DOCS_URL = 'https://ai.google.dev/gemini-api/docs/rate-limits';

export type GeminiConfig = {
  apiKey: string;
  model: string;
};

function isSecureStoreAvailable(): boolean {
  return typeof SecureStore.isAvailableAsync === 'function';
}

async function readSecure(id: string): Promise<string | null> {
  if (!isSecureStoreAvailable()) return null;
  try {
    if (!(await SecureStore.isAvailableAsync())) return null;
    return await SecureStore.getItemAsync(id);
  } catch {
    return null;
  }
}

async function writeSecure(id: string, value: string | null): Promise<boolean> {
  if (!isSecureStoreAvailable()) return false;
  try {
    if (!(await SecureStore.isAvailableAsync())) return false;
    if (value === null) await SecureStore.deleteItemAsync(id);
    else await SecureStore.setItemAsync(id, value);
    return true;
  } catch {
    return false;
  }
}

export async function getGeminiConfig(): Promise<GeminiConfig | null> {
  const apiKey = await readSecure(KEY_STORE_ID);
  if (!apiKey) return null;
  const model = (await readSecure(MODEL_STORE_ID)) || DEFAULT_GEMINI_MODEL;
  return { apiKey, model };
}

export async function saveGeminiConfig(input: {
  apiKey: string;
  model?: string;
}): Promise<boolean> {
  const apiKey = input.apiKey.trim();
  if (!apiKey) return false;
  const keySaved = await writeSecure(KEY_STORE_ID, apiKey);
  const modelSaved = await writeSecure(MODEL_STORE_ID, (input.model || DEFAULT_GEMINI_MODEL).trim());
  return keySaved && modelSaved;
}

export async function clearGeminiConfig(): Promise<void> {
  await writeSecure(KEY_STORE_ID, null);
  await writeSecure(MODEL_STORE_ID, null);
}

export type GeminiResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'no-network' | 'http' | 'blocked' | 'bad-response' | 'timeout' };

/**
 * One request, no automatic retries: a retried LLM call can double the
 * user's quota usage without adding value.
 */
export async function requestGemini(
  question: string,
  ctx: CoachContext,
  config: GeminiConfig,
  timeoutMs = 20000,
): Promise<GeminiResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model,
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildGeminiSystemPrompt() }] },
          contents: [{ role: 'user', parts: [{ text: buildGeminiUserPrompt(question, ctx) }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
        }),
      },
    );

    if (!response.ok) {
      return { ok: false, reason: response.status === 403 ? 'blocked' : 'http' };
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
      promptFeedback?: { blockReason?: string };
    };

    if (payload.promptFeedback?.blockReason) return { ok: false, reason: 'blocked' };
    const text = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();

    if (!text) return { ok: false, reason: 'bad-response' };
    return { ok: true, text };
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    return { ok: false, reason: aborted ? 'timeout' : 'no-network' };
  } finally {
    clearTimeout(timer);
  }
}

const FALLBACK_NOTES: Record<string, string> = {
  'no-network': 'Gemini could not be reached. Answering with the on-device coach.',
  timeout: 'Gemini timed out. Answering with the on-device coach.',
  http: 'Gemini rejected the request (check the key and quota). Answering on-device.',
  blocked: 'Gemini blocked this request. Answering on-device.',
  'bad-response': 'Gemini returned an empty answer. Answering on-device.',
};

/**
 * Asks the cloud coach when configured, and always produces an answer:
 * any failure degrades to the local engine with one honest line.
 */
export async function askCoach(
  question: string,
  ctx: CoachContext,
): Promise<CoachReply> {
  const local = localCoachReply(question, ctx);
  const config = await getGeminiConfig();
  if (!config) return local;

  const result = await requestGemini(question, ctx, config);
  if (!result.ok) {
    return { ...local, text: `${FALLBACK_NOTES[result.reason]}\n\n${local.text}` };
  }

  return {
    text: result.text,
    source: 'gemini',
    suggestedQuestions: local.suggestedQuestions,
  };
}
