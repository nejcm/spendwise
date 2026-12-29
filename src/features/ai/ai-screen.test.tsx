import type { UseChatReturn } from './types';
import { fireEvent, render, screen } from '@testing-library/react-native';

import AssistantMessage from '@/features/ai/components/assistant-message';

import { AiScreen } from './ai-screen';
import { useChat } from './use-chat';

jest.mock('./use-chat', () => ({
  useChat: jest.fn(),
}));

jest.mock('@/features/ai/components/assistant-message', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock('@/components/ui/skeleton', () => ({
  Skeleton: () => null,
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockRouterPush }),
}));

jest.mock('@/components/ui/icon', () => ({
  ArrowUp: () => null,
  Brain: () => null,
  Calendar: () => null,
  Check: () => null,
  ChevronDown: () => null,
  ChevronLeft: () => null,
  SlidersHorizontal: () => null,
  Bot: () => null,
  SquarePen: () => null,
  X: () => null,
}));

jest.mock('./components/scope-sheet', () => ({
  ScopeSheet: () => null,
}));

jest.mock('@/features/accounts/api', () => ({
  useAccounts: () => ({ data: [] }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

const mockRouterPush = jest.fn();
const chatHookMock = useChat as jest.MockedFunction<typeof useChat>;
const AssistantMessageMock = AssistantMessage as jest.MockedFunction<typeof AssistantMessage>;

function mockChat(overrides: Partial<UseChatReturn> = {}) {
  const base: UseChatReturn = {
    hasKey: true,
    isChatOn: true,
    messages: [],
    draftQuestion: '',
    isStreaming: false,
    streamedAssistantContent: '',
    errorMessage: null,
    toolStatus: null,
    actions: {
      send: jest.fn(),
      setDraft: jest.fn(),
      reset: jest.fn(),
      applyScope: jest.fn(),
      confirmWrite: jest.fn(),
      cancelWrite: jest.fn(),
    },
    scroll: {
      scrollViewRef: { current: null },
      onContentSizeChange: jest.fn(),
      onScrollViewLayout: jest.fn(),
      onMessageLayout: jest.fn(),
      shouldShowBottomFiller: false,
      bottomFillerHeight: 0,
    },
    getMessageRenderInfo: jest.fn(() => ({
      displayContent: '',
      isJustSent: false,
      isLiveStreaming: false,
      pendingWrite: null,
    })),
    markdownStyle: {},
  };

  chatHookMock.mockReturnValue({ ...base, ...overrides });
}

describe('ai screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('explains that AI chat requires a user-provided provider key', () => {
    mockChat({ hasKey: false, isChatOn: false });

    render(<AiScreen />);

    expect(screen.getByText('Bring your own AI key')).toBeTruthy();
    expect(screen.getByText(/They use your own API key, which stays on this phone/)).toBeTruthy();
    fireEvent.press(screen.getByText('Open AI settings'));
    expect(mockRouterPush).toHaveBeenCalledWith('/settings/ai');
    expect(screen.queryByPlaceholderText(/./)).toBeNull();
    expect(screen.queryByLabelText('New chat')).toBeNull();
  });

  it('shows an off state instead of the composer when Chat is switched off', () => {
    mockChat({ isChatOn: false });

    render(<AiScreen />);

    expect(screen.getByText('Chat is off')).toBeTruthy();
    fireEvent.press(screen.getByText('Open AI settings'));
    expect(mockRouterPush).toHaveBeenCalledWith('/settings/ai');
    expect(screen.queryByPlaceholderText(/./)).toBeNull();
    expect(screen.queryByLabelText('New chat')).toBeNull();
  });

  it('shows the focus chip with the default scope and starts a new chat from the header', () => {
    const reset = jest.fn();
    mockChat({
      messages: [{ id: 'user-1', role: 'user', content: 'Hi' }],
      actions: { send: jest.fn(), setDraft: jest.fn(), reset, applyScope: jest.fn(), confirmWrite: jest.fn(), cancelWrite: jest.fn() },
    });

    render(<AiScreen />);

    expect(screen.getByText(/ · All accounts$/)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('New chat'));
    expect(reset).toHaveBeenCalled();
  });

  it('places the bottom filler inside the message list', () => {
    mockChat({
      messages: [{ id: 'user-1', role: 'user', content: 'Hi' }],
      scroll: {
        scrollViewRef: { current: null },
        onContentSizeChange: jest.fn(),
        onScrollViewLayout: jest.fn(),
        onMessageLayout: jest.fn(),
        shouldShowBottomFiller: true,
        bottomFillerHeight: 240,
      },
    });

    render(<AiScreen />);

    expect(screen.getByTestId('ai-bottom-filler')).toHaveStyle({ height: 240 });
  });

  it('renders live assistant content as raw text while streaming', () => {
    mockChat({
      hasKey: true,
      messages: [{ id: 'assistant-1', role: 'assistant', content: '' }],
      isStreaming: true,
      streamedAssistantContent: 'hello **world**',
      getMessageRenderInfo: jest.fn(() => ({
        displayContent: 'hello **world**',
        isJustSent: false,
        isLiveStreaming: true,
        pendingWrite: null,
      })),
    });

    render(<AiScreen />);

    expect(screen.getByText('hello **world**')).toBeTruthy();
    expect(AssistantMessageMock).not.toHaveBeenCalled();
  });
});

it('shows a pending write with Confirm and Cancel on the streaming message', () => {
  const confirmWrite = jest.fn();
  const cancelWrite = jest.fn();
  mockChat({
    messages: [{ id: 'assistant-1', role: 'assistant', content: '' }],
    isStreaming: true,
    actions: { send: jest.fn(), setDraft: jest.fn(), reset: jest.fn(), applyScope: jest.fn(), confirmWrite, cancelWrite },
    getMessageRenderInfo: jest.fn(() => ({
      displayContent: '',
      isJustSent: false,
      isLiveStreaming: true,
      pendingWrite: { tool: 'recategorize_transactions' as const, transactions: [
        { id: 't1', date: 0, amount: -1250, currency: 'EUR' as const, account_name: 'Checking', category_name: 'Food' },
        { id: 't2', date: 0, amount: -800, currency: 'EUR' as const, account_name: 'Checking', category_name: null },
      ], categoryId: 'c1', categoryName: 'Groceries' },
    })),
  });

  render(<AiScreen />);

  expect(screen.getByText('Change category')).toBeTruthy();
  expect(screen.getByText('Groceries')).toBeTruthy();
  expect(screen.getByText('Move to')).toBeTruthy();
  expect(screen.getAllByText(/Checking/)).toHaveLength(2);
  fireEvent.press(screen.getByText('Confirm'));
  fireEvent.press(screen.getByText('Cancel'));
  expect(confirmWrite).toHaveBeenCalledTimes(1);
  expect(cancelWrite).toHaveBeenCalledTimes(1);
});
