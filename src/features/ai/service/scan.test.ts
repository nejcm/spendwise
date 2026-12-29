import { clearAppStore, setAiFeature, setAiProvider, setAnthropicApiKey, setCurrency, setGeminiApiKey, setOpenaiApiKey, setOpencodeApiKey } from '@/lib/store/store';
import { scanReceiptOpenAI } from './openai';
import { scanReceiptImage } from './scan';

let mockId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `scan-${++mockId}` }));
jest.mock('./openai', () => ({ scanReceiptOpenAI: jest.fn() }));

const scanMock = scanReceiptOpenAI as jest.MockedFunction<typeof scanReceiptOpenAI>;
const CATEGORIES = [{ id: 'cat_food', name: 'Groceries' }];

describe('scanReceiptImage', () => {
  beforeEach(() => {
    clearAppStore();
    setCurrency('EUR');
    setOpenaiApiKey('sk-test');
    scanMock.mockReset();
    jest.useFakeTimers().setSystemTime(new Date(2026, 10, 4, 12));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('sends nothing without an API key', async () => {
    setOpenaiApiKey(undefined);

    await expect(scanReceiptImage('b64', 'image/jpeg', CATEGORIES)).rejects.toThrow('No API key');
    expect(scanMock).not.toHaveBeenCalled();
  });

  it('blocks scans when disabled or when only another provider has a key', async () => {
    const spy = jest.spyOn(globalThis, 'fetch');
    setAiProvider('gemini');
    await expect(scanReceiptImage('b64', 'image/png', [])).rejects.toThrow('No API key');
    setGeminiApiKey('gem-key');
    setAiFeature('scan', false);
    await expect(scanReceiptImage('b64', 'image/png', [])).rejects.toThrow();
    expect(scanMock).not.toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();
  });

  it('routes Anthropic scans to the selected provider', async () => {
    setAiProvider('anthropic');
    setAnthropicApiKey('ant-key');
    const spy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ content: [{ type: 'text', text: '{"amount":20}' }] }),
    } as Response);
    await expect(scanReceiptImage('b64', 'image/png', [])).resolves.toMatchObject({ amount: 20 });
    expect(spy.mock.calls[0][1]?.headers).toMatchObject({ 'x-api-key': 'ant-key' });
  });

  it('requests structured Gemini JSON with nullable fields and ignores thoughts', async () => {
    setAiProvider('gemini');
    setGeminiApiKey('gem-key');
    const spy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: 'hidden', thought: true }, { text: '{"amount":123,"note":null}' }] } }] }),
    } as Response);
    await expect(scanReceiptImage('b64', 'image/png', CATEGORIES)).resolves.toMatchObject({ amount: 123, note: null });
    const [url, options] = spy.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
    expect(options?.headers).toMatchObject({ 'x-goog-api-key': 'gem-key' });
    const body = JSON.parse(options?.body as string);
    expect(body.contents[0].parts).toEqual([{ inlineData: { mimeType: 'image/png', data: 'b64' } }, { text: expect.stringContaining('Groceries') }]);
    expect(body.generationConfig).toMatchObject({
      thinkingConfig: { thinkingLevel: 'minimal' },
      responseMimeType: 'application/json',
      responseJsonSchema: { type: 'object', properties: { amount: { type: 'integer' } } },
    });
    for (const field of ['merchant_name', 'location', 'note', 'category_id']) {
      expect(body.generationConfig.responseJsonSchema.properties[field].anyOf).toEqual([{ type: 'string' }, { type: 'null' }]);
    }
  });

  it('uses independent OpenCode sessions and JSON image requests for scans', async () => {
    setAiProvider('opencode');
    setOpencodeApiKey('go-key');
    const spy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: '{"amount":123}' } }] }),
    } as Response);
    await expect(scanReceiptImage('b64', 'image/jpeg', CATEGORIES)).resolves.toMatchObject({ amount: 123 });
    await scanReceiptImage('b64', 'image/jpeg', CATEGORIES);
    const [url, options] = spy.mock.calls[0];
    expect(url).toBe('https://opencode.ai/inference/go/openai/v1/chat/completions');
    expect(options?.headers).toMatchObject({ 'Authorization': 'Bearer go-key', 'x-opencode-session': expect.stringMatching(/^ses_.+/) });
    expect(spy.mock.calls[1][1]?.headers).not.toEqual(options?.headers);
    expect(JSON.parse(options?.body as string)).toEqual({
      model: 'deepseek-v4.1-flash',
      reasoning_effort: 'low',
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: [
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,b64' } },
        { type: 'text', text: expect.stringContaining('Groceries') },
      ] }],
    });
  });

  it('parses JSON, rounds the amount to whole cents and fills defaults', async () => {
    scanMock.mockResolvedValue('{"amount": 1249.6, "merchant_name": "Lidl", "date": "12/03/2026", "type": "refund", "category_id": "cat_food"}');

    expect(await scanReceiptImage('b64', 'image/jpeg', CATEGORIES)).toEqual({
      amount: 1250,
      currency: 'EUR',
      date: '2026-11-04',
      merchant_name: 'Lidl',
      location: null,
      note: null,
      type: 'expense',
      category_id: 'cat_food',
    });
  });

  it('keeps a currency the receipt names', async () => {
    scanMock.mockResolvedValue('{"amount": 500, "currency": "USD", "date": "2026-10-30"}');

    expect(await scanReceiptImage('b64', 'image/png', CATEGORIES)).toMatchObject({ amount: 500, currency: 'USD', date: '2026-10-30' });
  });

  it.each([
    ['lowercase', 'usd', 'USD'],
    ['unsupported', 'XYZ', 'EUR'],
  ])('reads a %s currency code instead of rejecting the receipt', async (_case: string, currency: string, expected: string) => {
    scanMock.mockResolvedValue(`{"amount": 500, "currency": "${currency}"}`);

    expect(await scanReceiptImage('b64', 'image/png', CATEGORIES)).toMatchObject({ amount: 500, currency: expected });
  });

  it.each([
    ['prose', 'Sorry, I cannot read this receipt.', 'Could not parse'],
    ['missing amount', '{"merchant_name": "Lidl"}', 'No valid amount'],
    ['zero amount', '{"amount": 0}', 'No valid amount'],
    ['negative amount', '{"amount": -1250}', 'No valid amount'],
    ['amount as text', '{"amount": "12.50"}', 'No valid amount'],
  ])('rejects %s', async (_case: string, raw: string, message: string) => {
    scanMock.mockResolvedValue(raw);

    await expect(scanReceiptImage('b64', 'image/jpeg', CATEGORIES)).rejects.toThrow(message);
  });
});
