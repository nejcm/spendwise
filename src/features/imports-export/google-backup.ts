import { File, Paths } from 'expo-file-system';

// plugins/GoogleBackupAgent.kt uploads nothing to Google unless this file exists.
export const GOOGLE_BACKUP_FLAG = 'google-backup-enabled';

const flagFile = () => new File(Paths.document, GOOGLE_BACKUP_FLAG);

export function isGoogleBackupEnabled(): boolean {
  return flagFile().exists;
}

/** Throws when the choice could not be saved. */
export function setGoogleBackupEnabled(enabled: boolean) {
  const file = flagFile();
  if (file.exists === enabled) return;
  if (enabled) file.create();
  else file.delete();
}
