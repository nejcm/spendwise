package com.nejcm.spendwise.backup

import android.app.backup.BackupAgent
import android.app.backup.BackupDataInput
import android.app.backup.BackupDataOutput
import android.app.backup.FullBackupDataOutput
import android.os.Build
import android.os.ParcelFileDescriptor
import java.io.File

// Android can run this without the app's Application class, so React Native, Expo and MMKV are off limits here.
class GoogleBackupAgent : BackupAgent() {
  override fun onFullBackup(data: FullBackupDataOutput) {
    val isPhoneToPhone = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P &&
      (data.transportFlags and FLAG_DEVICE_TO_DEVICE_TRANSFER) != 0
    // The file is the switch in src/features/imports-export/google-backup.ts.
    if (isPhoneToPhone || File(filesDir, "google-backup-enabled").isFile) super.onFullBackup(data)
  }

  override fun onBackup(oldState: ParcelFileDescriptor?, data: BackupDataOutput?, newState: ParcelFileDescriptor?) = Unit

  override fun onRestore(data: BackupDataInput?, appVersionCode: Int, newState: ParcelFileDescriptor?) = Unit
}
