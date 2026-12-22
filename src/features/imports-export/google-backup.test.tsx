import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { Alert, Platform } from 'react-native';
import { fireEvent, render, screen } from '@/lib/test-utils';
import { GOOGLE_BACKUP_FLAG } from './google-backup';
import { ImportScreen } from './import-export-screen';

const mockFiles = new Set<string>();
let mockDiskError = false;

jest.mock('expo-file-system', () => ({
  Paths: { document: 'documents' },
  File: class {
    path: string;
    constructor(...parts: string[]) { this.path = parts.join('/'); }
    get exists() { return mockFiles.has(this.path); }
    create() {
      if (mockDiskError || this.exists) throw new Error('create');
      mockFiles.add(this.path);
    }

    delete() {
      if (mockDiskError || !this.exists) throw new Error('delete');
      mockFiles.delete(this.path);
    }
  },
}));
jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => null }));
jest.mock('expo-router', () => ({ useRouter: () => ({}) }));
jest.mock('@/components/ui/focus-aware-status-bar', () => ({ FocusAwareStatusBar: () => null }));

const NAME = 'Copy my data to my Google account';
const FLAG_PATH = `documents/${GOOGLE_BACKUP_FLAG}`;
const toggle = () => screen.getByLabelText(NAME);
const expectChecked = (checked: boolean) => expect(toggle().props.accessibilityState.checked).toBe(checked);

function renderScreen(os: typeof Platform.OS) {
  jest.replaceProperty(Platform, 'OS', os);
  return render(<QueryClientProvider client={new QueryClient()}><ImportScreen /></QueryClientProvider>);
}

beforeEach(() => {
  mockFiles.clear();
  mockDiskError = false;
});
afterEach(() => jest.restoreAllMocks());

it('is off by default, turns on, stays on after reopening, and turns off again', () => {
  const { unmount } = renderScreen('android');
  expectChecked(false);

  fireEvent.press(toggle());
  expectChecked(true);
  expect([...mockFiles]).toEqual([FLAG_PATH]);

  unmount();
  renderScreen('android');
  expectChecked(true);

  fireEvent.press(toggle());
  expectChecked(false);
  expect(mockFiles.size).toBe(0);
});

it.each([false, true])('keeps showing the saved choice (%s) when changing it fails', (saved: boolean) => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  if (saved) mockFiles.add(FLAG_PATH);
  renderScreen('android');
  mockDiskError = true;

  fireEvent.press(toggle());

  expectChecked(saved);
  expect(alert).toHaveBeenCalledWith('Error', 'Could not change Google backup. Please try again.');
});

it.each(['ios', 'web'] as const)('is hidden on %s', (os: typeof Platform.OS) => {
  renderScreen(os);
  expect(screen.getByText('Import a bank CSV')).toBeTruthy();
  expect(screen.queryByLabelText(NAME)).toBeNull();
});
