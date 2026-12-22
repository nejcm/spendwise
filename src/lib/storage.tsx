import type { StateStorage } from 'zustand/middleware';
import { createMMKV } from 'react-native-mmkv';

export const storage = createMMKV();

/** Overwrites the bytes of replaced and removed values, which MMKV otherwise leaves readable in its file. */
export function eraseDeletedValues() {
  try {
    // Trimming first packs live values together, so the filler covers everything after them.
    storage.trim();
    storage.set('filler', 'x'.repeat(262144));
    storage.remove('filler');
    storage.trim();
  }
  catch (e) {
    console.error('[Storage] Failed to erase deleted values', e);
  }
}

export const mmkvStorage: StateStorage & { getParseItem: <T>(name: string) => T | null; setJsonItem: <T>(name: string, value: T) => void } = {
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => storage.set(name, value),
  removeItem: (name) => storage.remove(name),
  getParseItem: <T,>(name: string): T | null => {
    const value = storage.getString(name);
    return value ? JSON.parse(value) || null : null;
  },
  setJsonItem: <T,>(name: string, value: T) => storage.set(name, JSON.stringify(value)),
};
