import type { SQLiteDatabase } from 'expo-sqlite';

import { createId } from '@/utils/uuid';

const examples = [
  {
    name: 'Estudio',
    color: '#6366F1',
    icon: 'book-outline',
    activities: ['Lectura', 'Curso', 'Universidad', 'Programación'],
  },
  {
    name: 'Trabajo',
    color: '#14B8A6',
    icon: 'briefcase-outline',
    activities: ['Desarrollo', 'Reuniones', 'Investigación'],
  },
  {
    name: 'Entrenamiento',
    color: '#F59E0B',
    icon: 'barbell-outline',
    activities: ['Powerlifting', 'Cardio', 'Movilidad'],
  },
  {
    name: 'Personal',
    color: '#F43F5E',
    icon: 'person-outline',
    activities: ['Descanso', 'Entretenimiento', 'Tareas personales'],
  },
] as const;

export async function seedDatabase(db: SQLiteDatabase, force = false): Promise<void> {
  const marker = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'seed_complete'",
  );
  if (marker && !force) return;
  const now = new Date().toISOString();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    for (const [categoryIndex, item] of examples.entries()) {
      const categoryId = createId();
      await transaction.runAsync(
        `INSERT INTO categories (id, name, color, icon, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [categoryId, item.name, item.color, item.icon, categoryIndex, now, now],
      );
      for (const [activityIndex, name] of item.activities.entries()) {
        await transaction.runAsync(
          `INSERT INTO activities (id, category_id, name, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [createId(), categoryId, name, activityIndex, now, now],
        );
      }
    }
    await transaction.runAsync(
      `INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES ('seed_complete', '1', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('theme', 'dark', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('use_24_hour', 'true', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('week_start', 'monday', ?)`,
      [now],
    );
    await transaction.runAsync(
      `INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES ('immersive_mode', 'true', ?)`,
      [now],
    );
  });
}
