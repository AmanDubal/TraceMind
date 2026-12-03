import { z } from 'zod';
import { env } from '../config';

export class AiProviderError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

export async function callOpenRouterStructured<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
}): Promise<T> {
  if (!env.OPENROUTER_API_KEY) {
    throw new AiProviderError('OPENROUTER_API_KEY is not configured.', 503);
  }

  let response: Response;
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json'
    };
    if (env.OPENROUTER_APP_URL) headers['HTTP-Referer'] = env.OPENROUTER_APP_URL;
    if (env.OPENROUTER_APP_NAME) headers['X-Title'] = env.OPENROUTER_APP_NAME;

    response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        temperature: 0.1,
        max_tokens: 3000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `${params.systemPrompt}\nReturn strictly valid JSON only. Do not use markdown or add claims unsupported by the supplied trace.` },
          { role: 'user', content: params.userPrompt }
        ]
      })
    });
  } catch (error: any) {
    throw new AiProviderError(`OpenRouter request failed: ${error.message || 'network error'}`, 502);
  }

  if (!response.ok) {
    const detail = await response.text();
    throw new AiProviderError(`OpenRouter request failed (${response.status}): ${detail.slice(0, 500)}`, response.status === 401 || response.status === 403 ? 502 : 502);
  }

  let payload: any;
  try {
    payload = await response.json();
  } catch {
    throw new AiProviderError('OpenRouter returned invalid JSON.', 502);
  }

  const text = payload?.choices?.[0]?.message?.content;
  if (typeof text !== 'string') {
    throw new AiProviderError('OpenRouter returned no structured message content.', 502);
  }

  try {
    const parsed = JSON.parse(text.replace(/```json/gi, '').replace(/```/g, '').trim());
    return params.schema.parse(parsed);
  } catch (error: any) {
    throw new AiProviderError(`OpenRouter response did not match the required schema: ${error.message || 'invalid output'}`, 502);
  }
}
