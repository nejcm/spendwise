import type { AiScope, ChatMessage } from '@/features/ai/types';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { generateId } from '@/lib/sqlite/helpers';
import { createSelectors } from '@/lib/utils';
import { mmkvStorage } from '../../lib/storage';

export const MAX_PERSISTED_AI_MESSAGES = 50;
export const MAX_PERSISTED_AI_CHARACTERS = 24_000;

export const DEFAULT_AI_SCOPE: AiScope = { period: { mode: 'this-month' }, accountIds: 'all' };

export type AiChatState = {
  messages: ChatMessage[];
  draftQuestion: string;
  lastUpdatedAt: number | null;
  scope?: AiScope;
  openCodeSession?: string;
};

const defaultState: AiChatState = {
  messages: [],
  draftQuestion: '',
  lastUpdatedAt: null,
  openCodeSession: undefined,
};

function getLastUpdatedAt(messages: ChatMessage[], draftQuestion: string) {
  return messages.length > 0 || draftQuestion.trim()
    ? Date.now()
    : null;
}

export function trimPersistedMessages(messages: ChatMessage[]) {
  const trimmedMessages = messages.slice(-MAX_PERSISTED_AI_MESSAGES);
  const length = (message: ChatMessage) => message.content.length + (message.openCodeReasoning?.length ?? 0);
  let totalCharacters = trimmedMessages.reduce((sum, message) => sum + length(message), 0);

  // Hidden reasoning yields before visible messages so a long reply never evicts the question that prompted it.
  const withoutReasoning = trimmedMessages.map((message) => {
    if (totalCharacters <= MAX_PERSISTED_AI_CHARACTERS || !message.openCodeReasoning) return message;
    totalCharacters -= message.openCodeReasoning.length;
    return { ...message, openCodeReasoning: undefined };
  });

  while (withoutReasoning.length > 1 && totalCharacters > MAX_PERSISTED_AI_CHARACTERS) {
    const removedMessage = withoutReasoning.shift();
    if (removedMessage) totalCharacters -= removedMessage.content.length;
  }

  if (withoutReasoning.length === 1 && totalCharacters > MAX_PERSISTED_AI_CHARACTERS) {
    const [message] = withoutReasoning;

    return [
      {
        ...message,
        openCodeReasoning: undefined,
        content: message.content.slice(0, MAX_PERSISTED_AI_CHARACTERS),
      },
    ];
  }

  return withoutReasoning;
}

function buildPersistedState(messages: ChatMessage[], draftQuestion: string) {
  const nextMessages = trimPersistedMessages(messages);

  return {
    messages: nextMessages,
    draftQuestion,
    lastUpdatedAt: getLastUpdatedAt(nextMessages, draftQuestion),
  };
}

const _useAiChatStore = create<AiChatState>()(
  persist(
    (): AiChatState => ({
      ...defaultState,
    }),
    {
      name: 'ai-chat-storage',
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);

export const useAiChatStore = createSelectors(_useAiChatStore);

export function getOpenCodeSession() {
  const existing = _useAiChatStore.getState().openCodeSession;
  if (existing) return existing;
  const openCodeSession = `ses_${generateId()}`;
  _useAiChatStore.setState({ openCodeSession });
  return openCodeSession;
}

export function setAiDraftQuestion(draftQuestion: string) {
  return _useAiChatStore.setState((state) => ({
    ...state,
    draftQuestion,
    lastUpdatedAt: getLastUpdatedAt(state.messages, draftQuestion),
  }));
}

export function appendAiMessage(message: ChatMessage) {
  return _useAiChatStore.setState((state) => ({
    ...state,
    ...buildPersistedState([...state.messages, message], state.draftQuestion),
  }));
}

export function setAiMessages(messages: ChatMessage[]) {
  return _useAiChatStore.setState((state) => ({
    ...state,
    ...buildPersistedState(messages, state.draftQuestion),
  }));
}

export function clearAiChat() {
  return _useAiChatStore.setState((state) => ({
    ...state,
    ...defaultState,
  }));
}

export function setAiScope(scope: AiScope) {
  return _useAiChatStore.setState({ scope });
}

export function getAiScope(): AiScope {
  return _useAiChatStore.getState().scope ?? DEFAULT_AI_SCOPE;
}
