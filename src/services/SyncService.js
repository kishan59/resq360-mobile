import NetInfo from '@react-native-community/netinfo';
import { Q } from '@nozbe/watermelondb';
import { createEncounterInDatabase } from './api';

export const syncOfflineRescues = async (database) => {
  try {
    const networkState = await NetInfo.fetch();
    if (!networkState.isConnected || !networkState.isInternetReachable) {
      return { success: false, message: 'No internet connection.' };
    }

    const rescuesCollection = database.get('rescues');
    const pendingRescues = await rescuesCollection.query(
      Q.where('status', Q.oneOf(['pending_sync', 'sync_failed']))
    ).fetch();

    if (pendingRescues.length === 0) {
      return { success: true, message: 'All caught up!', count: 0 };
    }

    let syncCount = 0;
    let failedCount = 0;

    for (const rescue of pendingRescues) {
      try {
        const payload = {
          initial_media_url: rescue.initialMediaUrl,
          initial_media_is_video: !!rescue.initialMediaIsVideo,
          initial_audio_url: rescue.audioUrl || null,
          pickup_lat: rescue.pickupLat,
          pickup_lon: rescue.pickupLon,
          pickup_accuracy_m: rescue.pickupAccuracyM ?? null,
          pickup_captured_at: rescue.pickupCapturedAt
            ? new Date(rescue.pickupCapturedAt).toISOString()
            : new Date().toISOString(),
          reporter_name: rescue.reporterName || null,
          reporter_phone: rescue.reporterPhone || null,
          reporter_is_anonymous: rescue.reporterIsAnonymous !== false,
          qr_code_id: rescue.qrCodeId || null,
          sync: {
            clientMutationId: rescue.clientMutationId,
            deviceId: rescue.deviceId,
            baseVersion: rescue.baseVersion || null,
            changedFields: [
              'initial_media_url',
              'initial_audio_url',
              'pickup_lat',
              'pickup_lon',
              'pickup_accuracy_m',
              'pickup_captured_at',
              'reporter_name',
              'reporter_phone',
              'reporter_is_anonymous'
            ]
          }
        };

        const response = await createEncounterInDatabase(payload);

        await database.write(async () => {
          await rescue.update(r => {
            r.status = 'synced';
            r.baseVersion = response?.sync?.serverVersion || null;
            r.serverEncounterId = response?.sync?.entityId || null;
            r.lastSyncError = null;
          });
        });

        syncCount++;
      } catch (err) {
        failedCount++;
        await database.write(async () => {
          await rescue.update(r => {
            r.status = 'sync_failed';
            r.lastSyncError = err.message || 'Sync failed';
          });
        });
      }
    }

    const message = failedCount > 0
      ? `Synced ${syncCount} records, ${failedCount} failed.`
      : `Synced ${syncCount} records!`;

    return {
      success: failedCount === 0,
      message,
      count: syncCount,
      failedCount
    };

  } catch (error) {
    return { success: false, message: 'Sync engine crashed.' };
  }
};