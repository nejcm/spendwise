import type { ProviderChatMessage, ToolCall } from '../types';
import { fetch as expoFetch } from 'expo/fetch';
import { ANTHROPIC_API_URL, ANTHROPIC_MAX_TOKENS, ANTHROPIC_MODEL } from '@/config';
import { streamSseEventsFromResponse } from './streaming';
import { TOOL_DEFINITIONS_ANTHROPIC } from './tools';

const MAX_PROVIDER_ERROR_LENGTH = 240;
const REFUSAL_MESSAGE = 'Anthropic declined this request';

function trimErrorMessage(message: string) {
  const trimmed = message.trim();
  if (trimmed.length <= MAX_PROVIDER_ERROR_LENGTH) return trimmed;
  return `${trimmed.slice(0, MAX_PROVIDER_ERROR_LENGTH)}...`;
}

async function buildAnthropicError(res: Response) {
  const fallbackMessage = 'Failed to get response from Anthropic';

  try {
    const errorText = await res.text();
    if (!errorText) return new Error(fallbackMessage);

    try {
      const errorJson = JSON.parse(errorText) as {
        error?: { message?: string };
      };
      const providerMessage = errorJson.error?.message?.trim();
      return new Error(providerMessage ? `Anthropic error: ${trimErrorMessage(providerMessage)}` : fallbackMessage);
    }
    catch {
      return new Error(fallbackMessage);
    }
  }
  catch {
    return new Error(fallbackMessage);
  }
}

// ─── Message Types ───

type AnthropicTextBlock = { type: 'text'; text: string };
type AnthropicThinkingBlock = { type: 'thinking'; thinking: string; signature: string };
type AnthropicRedactedThinkingBlock = { type: 'redacted_thinking'; data: string };
type AnthropicToolUseBlock = { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> };
type AnthropicToolResultBlock = { type: 'tool_result'; tool_use_id: string; content: string };
type AnthropicAssistantBlock = AnthropicTextBlock | AnthropicThinkingBlock | AnthropicRedactedThinkingBlock | AnthropicToolUseBlock;
type AnthropicContentBlock = AnthropicAssistantBlock | AnthropicToolResultBlock;

export type AnthropicStreamResponse
  = { readonly type: 'text'; readonly content: string }
    | { readonly type: 'tool_calls'; readonly content: string; readonly calls: readonly ToolCall[]; readonly blocks: readonly AnthropicAssistantBlock[] };

export type AnthropicRequestMessage = {
  role: 'user' | 'assistant';
  content: string | readonly AnthropicContentBlock[];
};

function parseToolArguments(raw: string): Record<string, unknown> {
  try {
    return raw ? JSON.parse(raw) as Record<string, unknown> : {};
  }
  catch {
    return {};
  }
}

export function buildAnthropicMessages(
  providerMessages: readonly ProviderChatMessage[],
): AnthropicRequestMessage[] {
  return providerMessages.map((m) => ({
    role: m.role === 'user' ? 'user' as const : 'assistant' as const,
    content: [{ type: 'text' as const, text: m.content }],
  }));
}

export function appendAnthropicToolCall(
  messages: readonly AnthropicRequestMessage[],
  blocks: readonly AnthropicAssistantBlock[],
): AnthropicRequestMessage[] {
  return [
    ...messages,
    { role: 'assistant', content: blocks },
  ];
}

export function appendAnthropicToolResult(
  messages: readonly AnthropicRequestMessage[],
  toolCallId: string,
  result: string,
): AnthropicRequestMessage[] {
  const lastMessage = messages.at(-1);
  const resultBlock: AnthropicToolResultBlock = { type: 'tool_result', tool_use_id: toolCallId, content: result };

  // Anthropic requires tool results in a user message. If the last message is already
  // a user message with tool_result blocks, append to it; otherwise create a new user message.
  if (lastMessage?.role === 'user' && Array.isArray(lastMessage.content)) {
    return [
      ...messages.slice(0, -1),
      { role: 'user', content: [...lastMessage.content, resultBlock] },
    ];
  }

  return [
    ...messages,
    { role: 'user', content: [resultBlock] },
  ];
}

const ANTHROPIC_HEADERS = {
  'Content-Type': 'application/json',
  'anthropic-version': '2023-06-01',
  'anthropic-dangerous-direct-browser-access': 'true',
} as const;

function buildHeaders(apiKey: string) {
  return { ...ANTHROPIC_HEADERS, 'x-api-key': apiKey };
}

type StreamAnthropicInput = {
  apiKey: string;
  systemPrompt: string;
  messages: readonly AnthropicRequestMessage[];
  onToken: (token: string) => void;
  signal?: AbortSignal;
};

export async function streamAskAnthropic({
  apiKey,
  systemPrompt,
  messages,
  onToken,
  signal,
}: StreamAnthropicInput): Promise<AnthropicStreamResponse> {
  const body = {
    model: ANTHROPIC_MODEL,
    max_tokens: ANTHROPIC_MAX_TOKENS,
    system: systemPrompt,
    messages,
    tools: TOOL_DEFINITIONS_ANTHROPIC,
    output_config: { effort: 'low' },
    stream: true,
  };

  const res = await expoFetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: { ...buildHeaders(apiKey), Accept: 'text/event-stream' },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    throw await buildAnthropicError(res);
  }

  let fullContent = '';
  let stopReason: string | undefined;
  // Thinking blocks must go back unchanged, in order, with the tool results.
  const blocks: AnthropicAssistantBlock[] = [];
  const toolInputJson = new Map<number, string>();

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
      const index: number = json?.index ?? 0;
      const block = blocks[index];

      if (eventType === 'content_block_start') {
        const start = json?.content_block;
        switch (start?.type) {
          case 'text':
            blocks[index] = { type: 'text', text: '' };
            break;
          case 'thinking':
            blocks[index] = { type: 'thinking', thinking: '', signature: '' };
            break;
          case 'redacted_thinking':
            blocks[index] = { type: 'redacted_thinking', data: start.data ?? '' };
            break;
          case 'tool_use':
            blocks[index] = { type: 'tool_use', id: start.id ?? '', name: start.name ?? '', input: {} };
            toolInputJson.set(index, '');
            break;
        }
        return;
      }

      if (eventType === 'content_block_delta') {
        const delta = json?.delta;
        if (delta?.type === 'text_delta' && typeof delta.text === 'string' && delta.text) {
          fullContent += delta.text;
          if (block?.type === 'text') block.text += delta.text;
          onToken(delta.text);
        }
        else if (delta?.type === 'thinking_delta' && block?.type === 'thinking' && typeof delta.thinking === 'string') {
          block.thinking += delta.thinking;
        }
        else if (delta?.type === 'signature_delta' && block?.type === 'thinking' && typeof delta.signature === 'string') {
          block.signature = delta.signature;
        }
        else if (delta?.type === 'input_json_delta' && typeof delta.partial_json === 'string' && toolInputJson.has(index)) {
          toolInputJson.set(index, toolInputJson.get(index) + delta.partial_json);
        }
        return;
      }

      if (eventType === 'content_block_stop') {
        if (block?.type === 'tool_use') block.input = parseToolArguments(toolInputJson.get(index) ?? '');
        return;
      }

      if (eventType === 'message_delta') {
        stopReason = json?.delta?.stop_reason ?? stopReason;
        return;
      }

      if (eventType === 'message_stop') return true;
    },
  });

  if (stopReason === 'refusal') throw new Error(REFUSAL_MESSAGE);

  const assistantBlocks = blocks.filter((b) => b && (b.type !== 'text' || b.text));
  const calls: ToolCall[] = assistantBlocks
    .filter((b): b is AnthropicToolUseBlock => b.type === 'tool_use')
    .map((b) => ({ id: b.id, name: b.name, arguments: b.input }));
  if (calls.length > 0) {
    return { type: 'tool_calls', content: fullContent, calls, blocks: assistantBlocks };
  }

  return { type: 'text', content: fullContent };
}

// ─── Receipt Scanning ───

type ScanReceiptAnthropicInput = {
  base64Image: string;
  mimeType: 'image/jpeg' | 'image/png';
  prompt: string;
  schema: Record<string, unknown>;
  apiKey: string;
};

export async function scanReceiptAnthropic({
  base64Image,
  mimeType,
  prompt,
  schema,
  apiKey,
}: ScanReceiptAnthropicInput): Promise<string> {
  const body = {
    model: ANTHROPIC_MODEL,
    max_tokens: ANTHROPIC_MAX_TOKENS,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mimeType, data: base64Image },
          },
          { type: 'text', text: prompt },
        ],
      },
    ],
  };

  const res = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: buildHeaders(apiKey),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw await buildAnthropicError(res);
  }

  const json = await res.json();
  if (json.stop_reason === 'refusal') throw new Error(REFUSAL_MESSAGE);
  const content = (json.content as Array<{ type: string; text?: string }> | undefined)
    ?.find((b) => b.type === 'text')
    ?.text;
  if (!content) throw new Error('Empty response from Anthropic');
  return content;
}
