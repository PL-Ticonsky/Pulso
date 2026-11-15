import * as SQLite from 'expo-sqlite';

import { BRAND } from '@/constants/brand';
import { migration001 } from '@/database/migrations/001_initial';
import { migration002 } from '@/database/migrations/002_goals';
import { migration003 } from '@/database/migrations/003_timer_projections';
import { seedDatabase } from '@/database/seed';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(
    'PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;',
  );
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current < 1) {
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(migration001);
      await transaction.execAsync('PRAGMA user_version = 1');
    });
  }
  if (current < 2) {
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(migration002);
      await transaction.execAsync('PRAGMA user_version = 2');
    });
  }
  if (current < 3) {
    await db.withExclusiveTransactionAsync(async (transaction) => {
      await transaction.execAsync(migration003);
      await transaction.execAsync('PRAGMA user_version = 3');
    });
  }
}

export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(BRAND.databaseName).then(async (db) => {
      await migrate(db);
      await seedDatabase(db);
      return db;
    });
  }
  return databasePromise;
}

export async function resetDatabaseForDevelopment(): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.execAsync(`
      DELETE FROM session_segments;
      DELETE FROM sessions;
      DELETE FROM activity_goals;
      DELETE FROM activities;
      DELETE FROM categories;
      DELETE FROM settings;
    `);
  });
  await seedDatabase(db, true);
}

export async function deleteAllUserData(): Promise<void> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.execAsync(`
      DELETE FROM session_segments;
      DELETE FROM sessions;
      DELETE FROM activity_goals;
      DELETE FROM activities;
      DELETE FROM categories;
      DELETE FROM settings;
    `);
    await transaction.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES ('seed_complete', '1', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES ('theme', 'dark', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES ('use_24_hour', 'true', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES ('week_start', 'monday', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES ('immersive_mode', 'true', ?)`,
      [now],
    );
    await transaction.execAsync(migration003);
  });
}
