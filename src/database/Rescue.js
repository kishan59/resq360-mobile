import { Model } from '@nozbe/watermelondb';
import { field, text, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Rescue extends Model {
  static table = 'rescues';

  @text('initial_media_url') initialMediaUrl;
  @field('initial_media_is_video') initialMediaIsVideo;
  @text('audio_url') audioUrl;

  @field('pickup_lat') pickupLat;
  @field('pickup_lon') pickupLon;
  @field('pickup_accuracy_m') pickupAccuracyM;
  @field('pickup_captured_at') pickupCapturedAt;

  @text('qr_code_id') qrCodeId;

  @text('reporter_name') reporterName;
  @text('reporter_phone') reporterPhone;
  @field('reporter_is_anonymous') reporterIsAnonymous;

  @text('status') status;
  @text('client_mutation_id') clientMutationId;
  @text('device_id') deviceId;
  @text('base_version') baseVersion;
  @text('server_encounter_id') serverEncounterId;
  @text('last_sync_error') lastSyncError;

  @readonly @date('created_at') createdAt;
  @readonly @date('updated_at') updatedAt;
}