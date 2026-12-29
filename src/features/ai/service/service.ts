import type { QueryClient } from '@tanstack/react-query';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { AiProviderType, AiScope, ChatMessage, ToolCall, WriteAction } from '../types';

import type { AnthropicStreamResponse } from './anthropic';
import type { OpenAiStreamResponse } from './openai';
import { AI_MAX_TOOL_ROUNDS } from '@/config';
import { getAccounts } from '@/features/accounts/queries';
import { translate } from '@/lib/i18n';
import { selectAiApiKey, selectIsAiFeatureOn, useAppStore } from '@/lib/store/store';
import { resolveScopeAccounts } from '../helpers';
import { getOpenCodeSession } from '../store';
import {
  appendAnthropicToolCall,
  appendAnthropicToolResult,
  buildAnthropicMessages,
  streamAskAnthropic,
} from './anthropic';
import { buildSystemPrompt } from './constants';
import { appendGeminiResults, buildGeminiMessages, streamAskGemini } from './gemini';
import {
  appendOpenAiToolCall,
  appendOpenAiToolResult,
  buildOpenAiMessages,
  streamAskOpenAI,
} from './openai';
import { appendOpenCodeResults, buildOpenCodeMessages, streamAskOpenCode } from './opencode';
import { executeToolCall, executeWriteToolCall, getToolStatusMessage, isWriteTool } from './tool-executor';

// Read before every provider call so removing the key or switching chat off stops a running tool loop.
function getChatKey(provider: AiProviderType) {
  const state = useAppStore.getState();
  const key = selectAiApiKey(state);
  if (state.aiProvider !== provider || !selectIsAiFeatureOn('chat')(state) || !key) throw new Error(translate('ai.unavailable'));
  return key;
}

// ─── Streaming with tool-call loop ───

type StreamAskWithToolsInput = {
  readonly messages: readonly ChatMessage[];
  readonly db: SQLiteDatabase;
  readonly queryClient: QueryClient;
  readonly scope: AiScope;
  /** Resolves true only when the user confirms the proposed write. */
  readonly confirmWrite: (action: WriteAction) => Promise<boolean>;
  readonly onToken: (token: string) => void;
  readonly onOpenCodeReasoning?: (reasoning: string) => void;
  readonly onToolStatus?: (status: string) => void;
  readonly signal?: AbortSignal;
};

export async function streamAskWithTools({
  messages,
  db,
  queryClient,
  scope,
  confirmWrite,
  onToken,
  onToolStatus,
  onOpenCodeReasoning,
  signal,
}: StreamAskWithToolsInput): Promise<string> {
  const provider = useAppStore.getState().aiProvider;
  getChatKey(provider);
  const { accounts, limited } = resolveScopeAccounts(await getAccounts(db), scope.accountIds);
  const systemPrompt = buildSystemPrompt(scope.period, limited);
  const accountIds = accounts.map((a) => a.id);
  const runTool = (call: ToolCall) => isWriteTool(call.name)
    ? executeWriteToolCall({ db, queryClient, accountIds, confirm: confirmWrite }, call.name, call.arguments)
    : executeToolCall(db, call.name, call.arguments, accountIds);

  async function runRounds<History, Result extends { type: 'tool_calls'; content: string; calls: readonly ToolCall[] }>(
    history: History,
    stream: (apiKey: string, history: History) => Promise<Result | { type: 'text'; content: string }>,
    append: (history: History, result: Result, outputs: string[]) => History,
  ) {
    for (let round = 0; ; round++) {
      const result = await stream(getChatKey(provider), history);
      if (result.type === 'text' || round === AI_MAX_TOOL_ROUNDS) return result.content;

      const outputs: string[] = [];
      for (const call of result.calls) {
        onToolStatus?.(getToolStatusMessage(call.name, call.arguments));
        outputs.push(await runTool(call));
      }
      history = append(history, result, outputs);
    }
  }

  switch (provider) {
    case 'openai':
      return runRounds(
        buildOpenAiMessages(systemPrompt, messages),
        (key, history) => streamAskOpenAI(key, history, onToken, signal),
        (history, result: Extract<OpenAiStreamResponse, { type: 'tool_calls' }>, outputs) => result.calls.reduce(
          (items, call, i) => appendOpenAiToolResult(items, call.id, outputs[i]),
          appendOpenAiToolCall(history, result.items),
        ),
      );
    case 'anthropic':
      return runRounds(
        buildAnthropicMessages(messages),
        (apiKey, history) => streamAskAnthropic({ apiKey, systemPrompt, messages: history, onToken, signal }),
        (history, result: Extract<AnthropicStreamResponse, { type: 'tool_calls' }>, outputs) => result.calls.reduce(
          (items, call, i) => appendAnthropicToolResult(items, call.id, outputs[i]),
          appendAnthropicToolCall(history, result.blocks),
        ),
      );
    case 'gemini':
      return runRounds(
        buildGeminiMessages(messages),
        (apiKey, contents) => streamAskGemini({ apiKey, systemPrompt, contents, onToken, signal }),
        appendGeminiResults,
      );
    case 'opencode': {
      const session = getOpenCodeSession();
      return runRounds(
        buildOpenCodeMessages(systemPrompt, messages),
        (apiKey, history) => streamAskOpenCode({ apiKey, session, messages: history, onToken, onOpenCodeReasoning, signal }),
        appendOpenCodeResults,
      );
    }
  }
}
