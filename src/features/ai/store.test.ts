import type { ChatMessage } from '@/features/ai/types';

import { storage } from '@/lib/storage';
import {
  appendAiMessage,
  clearAiChat,
  getOpenCodeSession,
  MAX_PERSISTED_AI_CHARACTERS,
  MAX_PERSISTED_AI_MESSAGES,
  setAiDraftQuestion,
  setAiMessages,
  trimPersistedMessages,
  useAiChatStore,
} from './store';

let mockId = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `chat-${++mockId}` }));

function createMessage(id: string, content: string): ChatMessage {
  return {
    id,
    role: 'user',
    content,
  };
}

describe('ai store', () => {
  beforeEach(() => {
    clearAiChat();
  });

  it('keeps only the most recent persisted messages up to the count limit', () => {
    const messages = Array.from(
      { length: MAX_PERSISTED_AI_MESSAGES + 5 },
      (_, index) => createMessage(`message-${index}`, `Question ${index}`),
    );

    setAiMessages(messages);

    expect(useAiChatStore.getState().messages).toHaveLength(MAX_PERSISTED_AI_MESSAGES);
    expect(useAiChatStore.getState().messages[0]?.id).toBe('message-5');
    expect(useAiChatStore.getState().messages.at(-1)?.id).toBe(`message-${MAX_PERSISTED_AI_MESSAGES + 4}`);
  });

  it('trims oldest messages when total transcript size exceeds the character limit', () => {
    const oversizedChunk = 'x'.repeat(Math.floor(MAX_PERSISTED_AI_CHARACTERS / 2));

    expect(trimPersistedMessages([
      createMessage('oldest', oversizedChunk),
      createMessage('middle', oversizedChunk),
      createMessage('latest', oversizedChunk),
    ])).toEqual([
      createMessage('middle', oversizedChunk),
      createMessage('latest', oversizedChunk),
    ]);
  });

  it('truncates a single oversized message to the character limit', () => {
    const oversizedMessage = createMessage('latest', 'x'.repeat(MAX_PERSISTED_AI_CHARACTERS + 25));

    expect(trimPersistedMessages([oversizedMessage])).toEqual([
      createMessage('latest', 'x'.repeat(MAX_PERSISTED_AI_CHARACTERS)),
    ]);
  });

  it('persists the OpenCode session independently of trimmed history and rotates it on reset', async () => {
    const session = getOpenCodeSession();
    setAiMessages(Array.from({ length: 60 }, (_, i) => createMessage(String(i), 'question')));
    const persisted = jest.mocked(storage.set).mock.calls.at(-1)![1] as string;
    clearAiChat();
    expect(getOpenCodeSession()).not.toBe(session);
    jest.mocked(storage.getString).mockReturnValueOnce(persisted);
    await useAiChatStore.persist.rehydrate();
    expect(getOpenCodeSession()).toBe(session);
  });

  it('keeps visible text when reasoning alone exceeds the transcript limit', () => {
    const reply = { id: 'a', role: 'assistant' as const, content: 'Answer', openCodeReasoning: 'x'.repeat(MAX_PERSISTED_AI_CHARACTERS) };
    const [saved] = trimPersistedMessages([reply]);
    expect(saved.content).toBe('Answer');
    expect(saved.openCodeReasoning).toBeUndefined();
  });

  it('drops hidden reasoning before evicting visible messages', () => {
    const question = createMessage('q', 'Question');
    const reply = { id: 'a', role: 'assistant' as const, content: 'Answer', openCodeReasoning: 'x'.repeat(MAX_PERSISTED_AI_CHARACTERS) };
    const saved = trimPersistedMessages([question, reply]);
    expect(saved.map((message) => message.content)).toEqual(['Question', 'Answer']);
    expect(saved.every((message) => message.openCodeReasoning === undefined)).toBe(true);
  });

  it('clears the persisted transcript and draft together', () => {
    setAiDraftQuestion('What changed this month?');
    appendAiMessage(createMessage('message-1', 'Show my latest expenses.'));
    clearAiChat();

    expect(useAiChatStore.getState().messages).toEqual([]);
    expect(useAiChatStore.getState().draftQuestion).toBe('');
    expect(useAiChatStore.getState().lastUpdatedAt).toBeNull();
  });
});
