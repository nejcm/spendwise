import { Linking } from 'react-native';
import { Alert } from '@/components/ui';
import { clearAppStore, getAppState, setOpenaiApiKey } from '@/lib/store/store';
import { act, fireEvent, render, screen } from '@/lib/test-utils';
import { AiSettingsScreen } from './ai-settings-screen';

jest.mock('expo-router', () => ({ useRouter: () => ({}) }));
jest.mock('@/components/ui/snackbar', () => ({ showSnackbar: jest.fn() }));

beforeEach(() => {
  clearAppStore();
  setOpenaiApiKey('sk-openai-key');
});

afterEach(() => jest.restoreAllMocks());

it('shows key status for four providers and discards unsaved edits when switching', () => {
  render(<AiSettingsScreen />);
  fireEvent.press(screen.getByText('AI Provider'));
  expect(screen.getByText('Key saved')).toBeTruthy();
  expect(screen.getAllByText('No key saved')).toHaveLength(3);
  expect(screen.getByRole('button', { name: /OpenAI/, selected: true })).toBeTruthy();
  fireEvent.press(screen.getByText('Google Gemini'));
  expect(getAppState().aiProvider).toBe('gemini');
  fireEvent.changeText(screen.getByPlaceholderText('AIza...'), 'unsaved');
  fireEvent.press(screen.getByText('AI Provider'));
  fireEvent.press(screen.getByText('OpenCode'));
  expect(screen.getByPlaceholderText('oc_sk_...').props.value).toBe('');
  expect(getAppState().geminiApiKey).toBeUndefined();
  expect(getAppState().openaiApiKey).toBe('sk-openai-key');
});

it.each([
  ['Google Gemini', 'geminiApiKey', 'https://aistudio.google.com/app/apikey'],
  ['OpenCode', 'opencodeApiKey', 'https://opencode.ai/console'],
] as const)('links, saves, replaces, and removes only the %s key', (provider: string, field: 'geminiApiKey' | 'opencodeApiKey', url: string) => {
  const link = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  render(<AiSettingsScreen />);
  fireEvent.press(screen.getByText('AI Provider'));
  fireEvent.press(screen.getByText(provider));
  fireEvent.press(screen.getByText('How to get an API key'));
  expect(link).toHaveBeenCalledWith(url);
  fireEvent.changeText(screen.getByLabelText(`${provider} API key`), '  private-key-1234  ');
  fireEvent.press(screen.getByText('Save'));
  expect(getAppState()[field]).toBe('private-key-1234');
  expect(screen.getByLabelText('Saved key, hidden')).toHaveTextContent('••••••••1234');
  fireEvent.press(screen.getByText('Replace'));
  fireEvent.changeText(screen.getByLabelText(`${provider} API key`), 'replacement');
  fireEvent.press(screen.getByText('Save'));
  expect(getAppState()[field]).toBe('replacement');
  fireEvent.press(screen.getByText('Remove key from this phone'));
  expect(alert.mock.calls[0][0]).toContain(provider);
  act(() => alert.mock.calls[0][2]?.find((button) => button.style === 'destructive')?.onPress?.());
  expect(getAppState()[field]).toBeUndefined();
  expect(getAppState().openaiApiKey).toBe('sk-openai-key');
});
