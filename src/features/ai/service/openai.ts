import type { ProviderChatMessage, ToolCall } from '../types';
import { fetch as expoFetch } from 'expo/fetch';
import { OPEN_AI_API_URL, OPEN_AI_MODEL, OPEN_AI_RESPONSES_URL } from '@/config';
import { checkResponse, providerError } from './provider-error';
import { streamSseEventsFromResponse } from './streaming';
import { TOOL_DEFINITIONS_OPENAI } from './tools';

/** A raw Responses API item, replayed unchanged on the next tool round (reasoning items must stay intact). */
export type OpenAiOutputItem = { type: string; [key: string]: unknown };

export type OpenAiInputItem
  = | { role: 'system' | 'user' | 'assistant'; content: string }
    | { type: 'function_call_output'; call_id: string; output: string }
    | OpenAiOutputItem;

export type OpenAiStreamResponse
  = | { readonly type: 'text'; readonly content: string }
    | { readonly type: 'tool_calls'; readonly content: string; readonly calls: readonly ToolCall[]; readonly items: readonly OpenAiOutputItem[] };

function parseToolArguments(raw: string): Record<string, unknown> {
  try {
    return raw ? JSON.parse(raw) as Record<string, unknown> : {};
  }
  catch {
    return {};
  }
}

export function buildOpenAiMessages(
  systemPrompt: string,
  providerMessages: readonly ProviderChatMessage[],
): OpenAiInputItem[] {
  return [
    { role: 'system', content: systemPrompt },
    ...providerMessages.map((m) => ({ role: m.role, content: m.content })),
  ];
}

export function appendOpenAiToolCall(
  messages: readonly OpenAiInputItem[],
  outputItems: readonly OpenAiOutputItem[],
): OpenAiInputItem[] {
  return [...messages, ...outputItems];
}

export function appendOpenAiToolResult(
  messages: readonly OpenAiInputItem[],
  toolCallId: string,
  result: string,
): OpenAiInputItem[] {
  return [
    ...messages,
    { type: 'function_call_output', call_id: toolCallId, output: result },
  ];
}

export async function streamAskOpenAI(
  apiKey: string,
  messages: readonly OpenAiInputItem[],
  onToken: (token: string) => void,
  signal?: AbortSignal,
): Promise<OpenAiStreamResponse> {
  // gpt-6-luna only supports tool calling on Chat Completions with reasoning disabled,
  // so reasoning with tools requires the Responses API.
  const body = {
    model: OPEN_AI_MODEL,
    input: messages,
    tools: TOOL_DEFINITIONS_OPENAI,
    reasoning: { effort: 'high' },
    store: false,
    include: ['reasoning.encrypted_content'],
    stream: true,
  };

  const res = await expoFetch(OPEN_AI_RESPONSES_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'text/event-stream',
    },
    body: JSON.stringify(body),
    signal,
  });

  await checkResponse(res, 'OpenAI', apiKey);

  let fullContent = '';
  const calls: ToolCall[] = [];
  const outputItems: OpenAiOutputItem[] = [];

  await streamSseEventsFromResponse(res, {
    signal,
    onEvent: async (event) => {
      const data = event.data.trim();
      if (!data) return;

      let json: any;
      try {
        json = JSON.parse(data);
      }
      catch {
        return;
      }

      const eventType = event.event ?? json?.type;
      if (eventType === 'response.output_text.delta') {
        const token = json?.delta;
        if (typeof token === 'string' && token) {
          fullContent += token;
          onToken(token);
        }
        return;
      }

      if (eventType === 'response.output_item.done') {
        const item = json?.item as OpenAiOutputItem | undefined;
        if (!item || typeof item.type !== 'string') return;
        outputItems.push(item);
        if (item.type === 'function_call') {
          calls.push({
            id: typeof item.call_id === 'string' ? item.call_id : '',
            name: typeof item.name === 'string' ? item.name : '',
            arguments: parseToolArguments(typeof item.arguments === 'string' ? item.arguments : ''),
          });
        }
        return;
      }

      if (eventType === 'response.completed') return true;

      if (eventType === 'response.failed' || eventType === 'error') {
        const message = json?.response?.error?.message ?? json?.error?.message ?? json?.message;
        throw providerError('OpenAI', apiKey, message);
      }
    },
  });

  if (calls.length > 0) {
    return { type: 'tool_calls', content: fullContent, calls, items: outputItems };
  }

  return { type: 'text', content: fullContent };
}

// ─── Receipt Scanning ───

export async function scanReceiptOpenAI(
  base64Image: string,
  mimeType: 'image/jpeg' | 'image/png',
  prompt: string,
  apiKey: string,
): Promise<string> {
  const body = {
    model: OPEN_AI_MODEL,
    reasoning_effort: 'high',
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:${mimeType};base64,${base64Image}`, detail: 'high' },
          },
          { type: 'text', text: prompt },
        ],
      },
    ],
  };

  const res = await fetch(OPEN_AI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  await checkResponse(res, 'OpenAI', apiKey);

  const json = await res.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from OpenAI');
  return content as string;
}
