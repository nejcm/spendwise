export function providerError(provider: string, apiKey: string, message?: unknown) {
  const raw = typeof message === 'string' ? message.trim() : '';
  const detail = apiKey ? raw.replaceAll(apiKey, '[redacted]') : raw;
  return new Error(detail ? `${provider} error: ${detail.slice(0, 240)}` : `Failed to get response from ${provider}`);
}

export async function checkResponse(res: Response, provider: string, apiKey: string) {
  if (res.ok) return;
  const body = await res.text().then((text) => JSON.parse(text)).catch(() => null);
  // Gemini streaming errors arrive as a one-element array.
  const payload = Array.isArray(body) ? body[0] : body;
  throw providerError(provider, apiKey, payload?.error?.message ?? payload?.message);
}
