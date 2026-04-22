import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

import schema from './schema';
import migrations from './migrations';
import Rescue from './Rescue';

const adapter = new SQLiteAdapter({
  schema,
  migrations,
  jsi: false,
  onSetUpError: error => {
    console.error('WatermelonDB failed to initialize:', error);
  }
});

export const database = new Database({
  adapter,
  modelClasses: [
    Rescue
  ],
});