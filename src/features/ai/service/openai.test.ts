import { fetch as expoFetch } from 'expo/fetch';
import { sseResponse } from '@/test-utils/sse-response';
import { appendOpenAiToolCall, appendOpenAiToolResult, buildOpenAiMessages, scanReceiptOpenAI, streamAskOpenAI } from './openai';

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));

const fetchMock = jest.mocked(expoFetch);
const MESSAGES = [{ role: 'user' as const, content: 'Set a food budget and show this month.' }];
const textDelta = (delta: string) => ({ type: 'response.output_text.delta', delta });

afterEach(() => jest.restoreAllMocks());

describe('streamAskOpenAI', () => {
  it('streams text and assembles tool calls from finished output items', async () => {
    fetchMock.mockResolvedValue(sseResponse([
      textDelta('Checking… '),
      { type: 'response.output_item.done', output_index: 0, item: { type: 'reasoning', id: 'rs_1', encrypted_content: 'cipher' } },
      { type: 'response.output_item.done', output_index: 1, item: { type: 'function_call', id: 'fc_a', call_id: 'call_a', name: 'set_category_budget', arguments: '{"category_id":"cat_food","amount":250}' } },
      { type: 'response.output_item.done', output_index: 2, item: { type: 'function_call', id: 'fc_b', call_id: 'call_b', name: 'get_summary', arguments: '{}' } },
      { type: 'response.completed', response: { id: 'resp_1' } },
    ]) as any);
    const tokens: string[] = [];

    const response = await streamAskOpenAI('sk-test', MESSAGES, (token) => tokens.push(token));

    expect(response).toEqual({
      type: 'tool_calls',
      content: 'Checking… ',
      calls: [
        { id: 'call_a', name: 'set_category_budget', arguments: { category_id: 'cat_food', amount: 250 } },
        { id: 'call_b', name: 'get_summary', arguments: {} },
      ],
      items: [
        { type: 'reasoning', id: 'rs_1', encrypted_content: 'cipher' },
        { type: 'function_call', id: 'fc_a', call_id: 'call_a', name: 'set_category_budget', arguments: '{"category_id":"cat_food","amount":250}' },
        { type: 'function_call', id: 'fc_b', call_id: 'call_b', name: 'get_summary', arguments: '{}' },
      ],
    });
    expect(tokens).toEqual(['Checking… ']);
  });

  it('replays reasoning and function call items before tool outputs', () => {
    const items = [
      { type: 'reasoning', id: 'rs_1', encrypted_content: 'cipher' },
      { type: 'function_call', id: 'fc_a', call_id: 'call_a', name: 'get_summary', arguments: '{}' },
    ];
    const next = appendOpenAiToolResult(
      appendOpenAiToolCall(buildOpenAiMessages('sys', MESSAGES), items),
      'call_a',
      '{"total":1}',
    );

    expect(next).toEqual([
      { role: 'system', content: 'sys' },
      { role: 'user', content: MESSAGES[0].content },
      ...items,
      { type: 'function_call_output', call_id: 'call_a', output: '{"total":1}' },
    ]);
  });

  it('requests gpt-6-luna with high reasoning on the Responses API', async () => {
    fetchMock.mockResolvedValue(sseResponse([textDelta('ok'), { type: 'response.completed', response: {} }]) as any);

    await streamAskOpenAI('sk-test', MESSAGES, jest.fn());

    expect(fetchMock.mock.calls.at(-1)![0]).toBe('https://api.openai.com/v1/responses');
    const requestBody = JSON.parse((fetchMock.mock.calls.at(-1)![1] as RequestInit).body as string);
    expect(requestBody).toMatchObject({
      model: 'gpt-6-luna',
      reasoning: { effort: 'high' },
      store: false,
      include: ['reasoning.encrypted_content'],
      stream: true,
    });
    expect(requestBody.tools[0]).toMatchObject({ type: 'function', name: 'get_summary' });
  });

  it('returns plain text when no tool is called', async () => {
    fetchMock.mockResolvedValue(sseResponse([textDelta('You spent '), textDelta('€42 on food.'), { type: 'response.completed', response: {} }]) as any);

    expect(await streamAskOpenAI('sk-test', MESSAGES, jest.fn())).toEqual({ type: 'text', content: 'You spent €42 on food.' });
  });

  it('surfaces stream errors', async () => {
    fetchMock.mockResolvedValue(sseResponse([{ type: 'error', error: { message: 'rate limited' } }]) as any);

    await expect(streamAskOpenAI('sk-test', MESSAGES, jest.fn())).rejects.toThrow('OpenAI error: rate limited');
  });
});

describe('scanReceiptOpenAI', () => {
  it('requests gpt-6-luna with high reasoning for JSON', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"amount":1}' } }] }),
    } as Response);

    expect(await scanReceiptOpenAI('b64', 'image/jpeg', 'prompt', 'sk-test')).toBe('{"amount":1}');
    const requestBody = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    expect(requestBody).toMatchObject({ model: 'gpt-6-luna', reasoning_effort: 'high', response_format: { type: 'json_object' } });
  });
});
