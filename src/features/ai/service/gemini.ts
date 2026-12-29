import type { ProviderChatMessage, ScanReceiptInput, ToolCall } from '../types';
import { fetch as expoFetch } from 'expo/fetch';
import { GEMINI_API_BASE_URL, GEMINI_MODEL } from '@/config';
import { checkResponse, providerError } from './provider-error';
import { streamSseEventsFromResponse } from './streaming';
import { TOOL_DEFINITIONS_OPENAI } from './tools';

type Part = {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: { name: string; id?: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; id?: string; response: Record<string, unknown> };
};
type Content = { role: 'user' | 'model'; parts: Part[] };
type GeminiResult = { type: 'tool_calls'; content: string; calls: ToolCall[]; parts: Part[] };

const GEMINI_MODEL_URL = `${GEMINI_API_BASE_URL}/${GEMINI_MODEL}`;

const functionDeclarations = TOOL_DEFINITIONS_OPENAI.map(({ name, description, parameters }) => ({
  name,
  description,
  parametersJsonSchema: parameters,
}));

function headers(apiKey: string) {
  return { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey };
}

export function buildGeminiMessages(messages: readonly ProviderChatMessage[]): Content[] {
  return messages.map(({ role, content }) => ({ role: role === 'assistant' ? 'model' : 'user', parts: [{ text: content }] }));
}

function parseFunctionResponse(output: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(output);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  }
  catch {}
  return { result: output };
}

export function appendGeminiResults(messages: Content[], result: GeminiResult, outputs: string[]): Content[] {
  const parts = result.calls.map(({ name, id }, index) => ({
    functionResponse: { name, id: id || undefined, response: parseFunctionResponse(outputs[index]) },
  }));
  return [...messages, { role: 'model', parts: result.parts }, { role: 'user', parts }];
}

export async function streamAskGemini({
  apiKey,
  systemPrompt,
  contents,
  onToken,
  signal,
}: {
  apiKey: string;
  systemPrompt: string;
  contents: Content[];
  onToken: (token: string) => void;
  signal?: AbortSignal;
}): Promise<GeminiResult | { type: 'text'; content: string }> {
  const res = await expoFetch(`${GEMINI_MODEL_URL}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    headers: { ...headers(apiKey), Accept: 'text/event-stream' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      tools: [{ functionDeclarations }],
      generationConfig: { thinkingConfig: { thinkingLevel: 'high' } },
    }),
    signal,
  });
  await checkResponse(res, 'Gemini', apiKey);

  let content = '';
  const parts: Part[] = [];
  const calls: ToolCall[] = [];
  await streamSseEventsFromResponse(res, {
    signal,
    onEvent: ({ data }) => {
      let json: any;
      try {
        json = JSON.parse(data);
      }
      catch {
        return;
      }
      if (json.error) throw providerError('Gemini', apiKey, json.error.message);
      const chunk: Part[] = json.candidates?.[0]?.content?.parts ?? [];
      for (const part of chunk) {
        // Gemini validates thought signatures on the original, unmerged parts.
        parts.push(part);
        if (part.thought) continue;
        if (part.text) {
          content += part.text;
          onToken(part.text);
        }
        if (part.functionCall) {
          const { id, name, args } = part.functionCall;
          calls.push({ id: id ?? '', name, arguments: args ?? {} });
        }
      }
    },
  });
  if (calls.length) return { type: 'tool_calls', content, calls, parts };
  if (!content) throw new Error('Empty response from Gemini');
  return { type: 'text', content };
}

export async function scanReceiptGemini({ base64Image, mimeType, prompt, apiKey, schema }: ScanReceiptInput): Promise<string> {
  const res = await fetch(`${GEMINI_MODEL_URL}:generateContent`, {
    method: 'POST',
    headers: headers(apiKey),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data: base64Image } }, { text: prompt }] }],
      generationConfig: {
        thinkingConfig: { thinkingLevel: 'minimal' },
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
      },
    }),
  });
  await checkResponse(res, 'Gemini', apiKey);
  const json = await res.json();
  const parts: Part[] = json.candidates?.[0]?.content?.parts ?? [];
  const content = parts.filter((part) => !part.thought).map((part) => part.text).join('');
  if (!content) throw new Error('Empty response from Gemini');
  return content;
}
