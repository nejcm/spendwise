import type { ChatMessage, ScanReceiptInput, ToolCall } from '../types';
import { fetch as expoFetch } from 'expo/fetch';
import { OPENCODE_API_URL, OPENCODE_MODEL } from '@/config';
import { generateId } from '@/lib/sqlite/helpers';
import { checkResponse, providerError } from './provider-error';
import { streamSseEventsFromResponse } from './streaming';
import { TOOL_DEFINITIONS_OPENAI } from './tools';

type FunctionCall = { id: string; type: 'function'; function: { name: string; arguments: string } };
type Message
  = | { role: 'system' | 'user'; content: string }
    | { role: 'assistant'; content: string; reasoning_content: string; tool_calls?: FunctionCall[] }
    | { role: 'tool'; content: string; tool_call_id: string };

type OpenCodeResult = { type: 'tool_calls'; content: string; calls: ToolCall[]; assistant: Message };

const tools = TOOL_DEFINITIONS_OPENAI.map(({ type, ...definition }) => ({ type, function: definition }));

function headers(apiKey: string, session: string) {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}`, 'x-opencode-session': session };
}

export function buildOpenCodeMessages(systemPrompt: string, messages: readonly ChatMessage[]): Message[] {
  return [
    { role: 'system', content: systemPrompt },
    ...messages.map(({ role, content, openCodeReasoning }): Message => role === 'assistant'
      ? { role, content, reasoning_content: openCodeReasoning ?? '' }
      : { role, content }),
  ];
}

export function appendOpenCodeResults(messages: Message[], result: OpenCodeResult, outputs: string[]): Message[] {
  const replies = result.calls.map(({ id }, index): Message => ({ role: 'tool', tool_call_id: id, content: outputs[index] }));
  return [...messages, result.assistant, ...replies];
}

export async function streamAskOpenCode({
  apiKey,
  session,
  messages,
  onToken,
  onOpenCodeReasoning,
  signal,
}: {
  apiKey: string;
  session: string;
  messages: Message[];
  onToken: (token: string) => void;
  onOpenCodeReasoning?: (reasoning: string) => void;
  signal?: AbortSignal;
}): Promise<OpenCodeResult | { type: 'text'; content: string }> {
  const res = await expoFetch(OPENCODE_API_URL, {
    method: 'POST',
    headers: { ...headers(apiKey, session), Accept: 'text/event-stream' },
    body: JSON.stringify({ model: OPENCODE_MODEL, messages, tools, stream: true, reasoning_effort: 'high' }),
    signal,
  });
  await checkResponse(res, 'OpenCode', apiKey);

  let content = '';
  let reasoning = '';
  const pending = new Map<number, FunctionCall>();
  await streamSseEventsFromResponse(res, {
    signal,
    onEvent: ({ data }) => {
      if (data.trim() === '[DONE]') return true;
      let json: any;
      try {
        json = JSON.parse(data);
      }
      catch {
        return;
      }
      if (json.error) throw providerError('OpenCode', apiKey, json.error.message);
      const delta = json.choices?.[0]?.delta;
      if (delta?.content) {
        content += delta.content;
        onToken(delta.content);
      }
      reasoning += delta?.reasoning_content ?? '';
      for (const part of delta?.tool_calls ?? []) {
        const index = part.index ?? 0;
        const call = pending.get(index) ?? { id: '', type: 'function', function: { name: '', arguments: '' } };
        call.id = part.id || call.id;
        call.function.name += part.function?.name ?? '';
        call.function.arguments += part.function?.arguments ?? '';
        pending.set(index, call);
      }
    },
  });

  if (!pending.size) {
    if (!content) throw new Error('Empty response from OpenCode');
    if (reasoning) onOpenCodeReasoning?.(reasoning);
    return { type: 'text', content };
  }

  const toolCalls = [...pending.entries()].sort(([a], [b]) => a - b).map(([, call]) => call);
  const calls = toolCalls.map(({ id, function: fn }) => {
    if (!id || !fn.name) throw new Error('Incomplete tool call from OpenCode');
    let args: unknown;
    try {
      args = JSON.parse(fn.arguments || '{}');
    }
    catch {
      throw new Error('Invalid tool arguments from OpenCode');
    }
    if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Invalid tool arguments from OpenCode');
    return { id, name: fn.name, arguments: args as Record<string, unknown> };
  });
  // DeepSeek requires reasoning_content on assistant turns whenever tools are enabled.
  const assistant: Message = { role: 'assistant', content, reasoning_content: reasoning, tool_calls: toolCalls };
  return { type: 'tool_calls', content, calls, assistant };
}

export async function scanReceiptOpenCode({ apiKey, base64Image, mimeType, prompt }: ScanReceiptInput): Promise<string> {
  const res = await fetch(OPENCODE_API_URL, {
    method: 'POST',
    headers: headers(apiKey, `ses_${generateId()}`),
    body: JSON.stringify({
      model: OPENCODE_MODEL,
      reasoning_effort: 'low',
      response_format: { type: 'json_object' },
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Image}` } },
          { type: 'text', text: prompt },
        ],
      }],
    }),
  });
  await checkResponse(res, 'OpenCode', apiKey);
  const json = await res.json();
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from OpenCode');
  return content;
}
