import { appSchema, tableSchema } from '@nozbe/watermelondb';

export default appSchema({
  version: 4,
  tables: [
    tableSchema({
      name: 'rescues',
      columns: [
        { name: 'initial_media_url', type: 'string' },
        { name: 'initial_media_is_video', type: 'boolean' },
        { name: 'audio_url', type: 'string', isOptional: true },
        { name: 'pickup_lat', type: 'number' },
        { name: 'pickup_lon', type: 'number' },
        { name: 'pickup_accuracy_m', type: 'number', isOptional: true },
        { name: 'pickup_captured_at', type: 'number', isOptional: true },
        { name: 'qr_code_id', type: 'string', isOptional: true },
        
        { name: 'reporter_name', type: 'string', isOptional: true },
        { name: 'reporter_phone', type: 'string', isOptional: true },
        { name: 'reporter_is_anonymous', type: 'boolean', isOptional: true },
        
        { name: 'status', type: 'string' },
        { name: 'client_mutation_id', type: 'string' },
        { name: 'device_id', type: 'string' },
        { name: 'base_version', type: 'string', isOptional: true },
        { name: 'server_encounter_id', type: 'string', isOptional: true },
        { name: 'last_sync_error', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});