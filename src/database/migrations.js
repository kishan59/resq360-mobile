import { schemaMigrations, addColumns } from '@nozbe/watermelondb/Schema/migrations';

export default schemaMigrations({
  migrations: [
    {
      toVersion: 3,
      steps: [
        addColumns({
          table: 'rescues',
          columns: [
            { name: 'pickup_accuracy_m', type: 'number', isOptional: true },
            { name: 'pickup_captured_at', type: 'number', isOptional: true },
            { name: 'client_mutation_id', type: 'string' },
            { name: 'device_id', type: 'string' },
            { name: 'base_version', type: 'string', isOptional: true },
            { name: 'server_encounter_id', type: 'string', isOptional: true },
            { name: 'last_sync_error', type: 'string', isOptional: true },
          ]
        })
      ]
    },
    {
      toVersion: 4,
      steps: [
        addColumns({
          table: 'rescues',
          columns: [
            { name: 'reporter_is_anonymous', type: 'boolean', isOptional: true },
          ]
        })
      ]
    }
  ]
});
