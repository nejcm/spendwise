import type { QueryClient } from '@tanstack/react-query';
import type { SQLiteDatabase } from 'expo-sqlite';
import { fetch as expoFetch } from 'expo/fetch';
import { AI_MAX_TOOL_ROUNDS } from '@/config';
import { clearAppStore, setAiFeature, setAiProvider, setAnthropicApiKey, setGeminiApiKey, setOpenaiApiKey, setOpencodeApiKey } from '@/lib/store/store';
import { errorResponse, sseResponse } from '@/test-utils/sse-response';
import { clearAiChat } from '../store';
import { streamAskOpenAI } from './openai';
import { streamAskWithTools } from './service';
import { executeToolCall, executeWriteToolCall } from './tool-executor';

let mockId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `session-${++mockId}` }));
jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));
jest.mock('@/features/accounts/queries', () => ({ getAccounts: jest.fn(async () => []) }));
jest.mock('./openai', () => ({
  ...jest.requireActual<object>('./openai'),
  streamAskOpenAI: jest.fn(),
}));
jest.mock('./tool-executor', () => ({
  executeToolCall: jest.fn(),
  executeWriteToolCall: jest.fn(async () => '{"status":"cancelled"}'),
  isWriteTool: (name: string) => name === 'set_category_budget',
  getToolStatusMessage: () => '',
}));

const streamMock = streamAskOpenAI as jest.MockedFunction<typeof streamAskOpenAI>;
const toolMock = executeToolCall as jest.MockedFunction<typeof executeToolCall>;

const confirmWrite = jest.fn(async () => false);

const fetchMock = jest.mocked(expoFetch as typeof fetch);
const onToken = jest.fn();
const onOpenCodeReasoning = jest.fn();

function ask() {
  return streamAskWithTools({
    messages: [
      { id: 'a', role: 'assistant', content: 'Hello', openCodeReasoning: 'previous' },
      { id: 'q', role: 'user', content: 'Hi' },
    ],
    db: {} as SQLiteDatabase,
    queryClient: {} as QueryClient,
    confirmWrite,
    scope: { period: { mode: 'this-month' }, accountIds: 'all' },
    onToken,
    onOpenCodeReasoning,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  clearAppStore();
  clearAiChat();
  streamMock.mockReset();
  toolMock.mockReset().mockResolvedValue('{}');
  setOpenaiApiKey('sk-test');
  streamMock.mockResolvedValueOnce({ type: 'tool_calls', content: '', calls: [{ id: 'c1', name: 'get_summary', arguments: {} }], items: [] });
  streamMock.mockResolvedValue({ type: 'text', content: 'Answer' });
});

describe('streamAskWithTools', () => {
  it('reads the key again for each round of the tool loop', async () => {
    toolMock.mockImplementation(async () => {
      setOpenaiApiKey('sk-new');
      return '{}';
    });

    await expect(ask()).resolves.toBe('Answer');
    expect(streamMock.mock.calls.map(([key]) => key)).toEqual(['sk-test', 'sk-new']);
  });

  it.each([
    ['the key is removed', () => setOpenaiApiKey(undefined)],
    ['the provider changes', () => {
      setGeminiApiKey('other-key');
      setAiProvider('gemini');
    }],
    ['Chat is switched off', () => setAiFeature('chat', false)],
  ])('stops before the next provider call when %s mid-loop', async (_: string, turnOff: () => void) => {
    toolMock.mockImplementation(async () => {
      turnOff();
      return '{}';
    });

    await expect(ask()).rejects.toThrow();
    expect(streamMock).toHaveBeenCalledTimes(1);
  });

  it('sends nothing when Chat is off', async () => {
    setAiFeature('chat', false);

    await expect(ask()).rejects.toThrow();
    expect(streamMock).not.toHaveBeenCalled();
  });
});

it('routes write tools through the confirmation path', async () => {
  streamMock.mockReset();
  streamMock.mockResolvedValueOnce({ type: 'tool_calls', content: '', calls: [{ id: 'c1', name: 'set_category_budget', arguments: { category_id: 'c', budget_cents: 100 } }], items: [] });
  streamMock.mockResolvedValue({ type: 'text', content: 'Answer' });

  await expect(ask()).resolves.toBe('Answer');
  expect(toolMock).not.toHaveBeenCalled();
  expect(executeWriteToolCall).toHaveBeenCalledWith({ db: {}, queryClient: {}, accountIds: [], confirm: confirmWrite }, 'set_category_budget', { category_id: 'c', budget_cents: 100 });
});

function request(index: number) {
  const [url, options] = fetchMock.mock.calls[index];
  return { url, headers: options?.headers, body: JSON.parse(options?.body as string) };
}

const geminiChunk = (...parts: object[]) => ({ candidates: [{ content: { role: 'model', parts } }] });
const delta = (value: object) => ({ choices: [{ delta: value }] });

it('sends the selected Anthropic key and streams its answer', async () => {
  setAiProvider('anthropic');
  setAnthropicApiKey('ant-key');
  fetchMock.mockResolvedValueOnce(sseResponse([{ type: 'content_block_delta', delta: { type: 'text_delta', text: 'ok' } }]));
  await expect(ask()).resolves.toBe('ok');
  expect(request(0).headers).toMatchObject({ 'x-api-key': 'ant-key' });
});

it.each(['gemini', 'opencode'] as const)('never falls back to a saved OpenAI key for %s', async (provider: 'gemini' | 'opencode') => {
  setAiProvider(provider);
  await expect(ask()).rejects.toThrow('AI chat is off');
  expect(fetchMock).not.toHaveBeenCalled();
  expect(streamMock).not.toHaveBeenCalled();
});

it('replays signed Gemini parts verbatim and groups ordered parallel answers into one user message', async () => {
  setAiProvider('gemini');
  setGeminiApiKey('gemini-key');
  const parts = [
    { thought: true, text: 'internal' },
    { text: 'Checking…' },
    { functionCall: { name: 'get_summary', id: 'a', args: { start_date: '2026-05-01' } }, thoughtSignature: 'sig' },
    { functionCall: { name: 'get_accounts_and_categories' } },
    { text: '', thoughtSignature: 'tail' },
  ];
  fetchMock.mockResolvedValueOnce(sseResponse(['keepalive', ...parts.map((part) => geminiChunk(part))]))
    .mockResolvedValueOnce(sseResponse([geminiChunk({ text: '€' }), geminiChunk({ text: '12' })]));
  toolMock.mockResolvedValueOnce('{"total":1200}').mockResolvedValueOnce('{"categories":[]}');

  await expect(ask()).resolves.toBe('€12');
  expect(onToken.mock.calls.flat()).toEqual(['Checking…', '€', '12']);
  expect(request(0)).toMatchObject({
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse',
    headers: { 'x-goog-api-key': 'gemini-key' },
    body: {
      generationConfig: { thinkingConfig: { thinkingLevel: 'high' } },
      contents: [{ role: 'model', parts: [{ text: 'Hello' }] }, { role: 'user', parts: [{ text: 'Hi' }] }],
    },
  });
  expect(request(0).body.tools[0].functionDeclarations).toHaveLength(8);
  expect(toolMock).toHaveBeenCalledWith({}, 'get_summary', { start_date: '2026-05-01' }, []);
  expect(request(1).body.contents.slice(2)).toEqual([
    { role: 'model', parts },
    { role: 'user', parts: [
      { functionResponse: { id: 'a', name: 'get_summary', response: { total: 1200 } } },
      { functionResponse: { name: 'get_accounts_and_categories', response: { categories: [] } } },
    ] },
  ]);
});

it('limits repeated tool requests and never executes a call from the final response', async () => {
  setAiProvider('gemini');
  setGeminiApiKey('gemini-key');
  for (let i = 0; i <= AI_MAX_TOOL_ROUNDS; i++) {
    fetchMock.mockResolvedValueOnce(sseResponse([geminiChunk({ functionCall: { name: 'get_summary' } })]));
  }
  await ask();
  expect(fetchMock).toHaveBeenCalledTimes(AI_MAX_TOOL_ROUNDS + 1);
  expect(toolMock).toHaveBeenCalledTimes(AI_MAX_TOOL_ROUNDS);
});

it('assembles interleaved OpenCode calls and replays reasoning only in assistant messages', async () => {
  setAiProvider('opencode');
  setOpencodeApiKey('go-key');
  fetchMock.mockResolvedValueOnce(sseResponse([
    'keepalive',
    delta({ reasoning_content: 'hid' }),
    delta({ reasoning_content: 'den', content: 'Looking…' }),
    delta({ tool_calls: [
      { index: 0, id: 'a', type: 'function', function: { name: 'get_transactions', arguments: '{"lim' } },
      { index: 1, id: 'b', type: 'function', function: { name: 'get_summary', arguments: '{' } },
    ] }),
    delta({ tool_calls: [{ index: 1, id: '', function: { arguments: '}' } }, { index: 0, id: '', function: { arguments: 'it":2}' } }] }),
    '[DONE]',
  ])).mockResolvedValueOnce(sseResponse([delta({ reasoning_content: 'final' }), delta({ content: '€' }), delta({ content: '12' }), '[DONE]']));
  toolMock.mockResolvedValueOnce('{"transactions":[]}').mockResolvedValueOnce('{"total":1200}');

  await expect(ask()).resolves.toBe('€12');
  expect(onToken.mock.calls.flat()).toEqual(['Looking…', '€', '12']);
  expect(onOpenCodeReasoning).toHaveBeenCalledWith('final');
  expect(request(0)).toMatchObject({
    url: 'https://opencode.ai/inference/go/openai/v1/chat/completions',
    headers: { 'Authorization': 'Bearer go-key', 'x-opencode-session': expect.stringMatching(/^ses_.+/) },
    body: { model: 'deepseek-v4.1-flash', stream: true, reasoning_effort: 'high' },
  });
  expect(request(0).body.tools).toHaveLength(8);
  expect(request(0).body.tools[0]).toMatchObject({ type: 'function', function: { name: 'get_summary' } });
  expect(request(1).headers).toEqual(request(0).headers);
  expect(request(1).body.messages.slice(1)).toEqual([
    { role: 'assistant', content: 'Hello', reasoning_content: 'previous' },
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'Looking…', reasoning_content: 'hidden', tool_calls: [
      { id: 'a', type: 'function', function: { name: 'get_transactions', arguments: '{"limit":2}' } },
      { id: 'b', type: 'function', function: { name: 'get_summary', arguments: '{}' } },
    ] },
    { role: 'tool', tool_call_id: 'a', content: '{"transactions":[]}' },
    { role: 'tool', tool_call_id: 'b', content: '{"total":1200}' },
  ]);
  expect(toolMock).toHaveBeenCalledWith({}, 'get_transactions', { limit: 2 }, []);
});

it('treats OpenCode tool deltas without an index as the first call', async () => {
  setAiProvider('opencode');
  setOpencodeApiKey('go-key');
  fetchMock.mockResolvedValueOnce(sseResponse([
    delta({ tool_calls: [{ id: 'a', type: 'function', function: { name: 'get_summary', arguments: '{}' } }] }),
    '[DONE]',
  ])).mockResolvedValueOnce(sseResponse([delta({ content: 'Done' }), '[DONE]']));

  await expect(ask()).resolves.toBe('Done');
  expect(toolMock).toHaveBeenCalledWith({}, 'get_summary', {}, []);
});

it('reports malformed OpenCode tool arguments cleanly', async () => {
  setAiProvider('opencode');
  setOpencodeApiKey('go-key');
  fetchMock.mockResolvedValueOnce(sseResponse([
    delta({ tool_calls: [{ index: 0, id: 'a', type: 'function', function: { name: 'get_summary', arguments: '{"start_date":' } }] }),
    '[DONE]',
  ]));

  await expect(ask()).rejects.toThrow('Invalid tool arguments from OpenCode');
});

it('keeps the same OpenCode session across questions until chat reset', async () => {
  setAiProvider('opencode');
  setOpencodeApiKey('go-key');
  for (let i = 0; i < 3; i++) {
    if (i === 2) clearAiChat();
    fetchMock.mockResolvedValueOnce(sseResponse([delta({ content: 'Answer' })]));
    await ask();
  }
  expect(request(1).headers).toEqual(request(0).headers);
  expect(request(2).headers).not.toEqual(request(0).headers);
});

it('redacts a key echoed in provider errors and unwraps unstructured or array bodies', async () => {
  setAiProvider('gemini');
  setGeminiApiKey('secret');
  fetchMock.mockResolvedValueOnce(errorResponse(401, '{"error":{"message":"Invalid key secret"}}'))
    .mockResolvedValueOnce(errorResponse(502, '<html>secret</html>'))
    .mockResolvedValueOnce(errorResponse(400, '[{"error":{"message":"Array wrapped secret"}}]'));
  await expect(ask()).rejects.toThrow('Gemini error: Invalid key [redacted]');
  await expect(ask()).rejects.toThrow('Failed to get response from Gemini');
  await expect(ask()).rejects.toThrow('Gemini error: Array wrapped [redacted]');
});
