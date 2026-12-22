import * as SecureStore from 'expo-secure-store';
import { IS_WEB } from './base';
import { storage } from './storage';

export function getSecret(name: string): string | undefined {
  try {
    return (IS_WEB ? storage.getString(name) : SecureStore.getItem(name)) || undefined;
  }
  catch {
    return undefined;
  }
}

/** Throws when the device refuses to store the value; an empty value clears it. */
export function setSecret(name: string, value = '') {
  if (IS_WEB) {
    storage.set(name, value);
    return;
  }
  SecureStore.setItem(name, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
}
