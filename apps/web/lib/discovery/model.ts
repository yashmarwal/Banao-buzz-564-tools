/**
 * The research model for the daily report: Google Gemini, on its free tier. One request per run. The key lives only on
 * the server.
 */
import type { Fetch } from './discovery';

export const GEMINI_MODEL_DEFAULT = 'gemini-2.5-flash';

export interface ModelEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
}

export interface ModelAnswer {
  text: string;
  provider: 'gemini';
}

/** Google Gemini: asks for the report as JSON and returns the text of the reply. */
export async function askGemini(prompt: string, env: ModelEnv, fetchFn: Fetch): Promise<string> {
  const model = env.GEMINI_MODEL || GEMINI_MODEL_DEFAULT;
  const res = await (fetchFn as any)(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY as string },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        // Thinking is off: the report is extraction, and hidden reasoning used the whole output budget, cutting the JSON short.
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 32768,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 }
        }
      })
    }
  );
  if (!res.ok) throw new Error(`Gemini answered ${res.status}.`);
  const data = await res.json();
  return (data.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('');
}

/** Asks Gemini. Throws, with the reason, when there is no key, the call fails, or the reply has no text. */
export async function askModel(prompt: string, env: ModelEnv, fetchFn: Fetch): Promise<ModelAnswer> {
  if (!env.GEMINI_API_KEY) throw new Error('No research model is configured (set GEMINI_API_KEY).');
  const text = await askGemini(prompt, env, fetchFn);
  if (!text.trim()) throw new Error('Gemini answered with no text.');
  return { text, provider: 'gemini' };
}
