import { getDatabase } from '@/database/database';
import { type ActivityRow, type CategoryRow, mapActivity, mapCategory } from '@/database/mappers';
import { normalizeCatalogName } from '@/features/categories/validation';
import type { Activity, Category } from '@/types/models';
import { AppError } from '@/utils/errors';
import { createId } from '@/utils/uuid';

export async function listCategories(includeArchived = false): Promise<Category[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<CategoryRow>(
    `SELECT * FROM categories ${includeArchived ? '' : 'WHERE is_archived = 0'}
     ORDER BY is_archived, sort_order, name COLLATE NOCASE`,
  );
  return rows.map(mapCategory);
}

export async function listActivities(
  categoryId?: string,
  includeArchived = false,
): Promise<Activity[]> {
  const db = await getDatabase();
  const where: string[] = [];
  const params: string[] = [];
  if (categoryId) {
    where.push('category_id = ?');
    params.push(categoryId);
  }
  if (!includeArchived) where.push('is_archived = 0');
  const rows = await db.getAllAsync<ActivityRow>(
    `SELECT * FROM activities ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
     ORDER BY is_archived, sort_order, name COLLATE NOCASE`,
    params,
  );
  return rows.map(mapActivity);
}

export async function createCategory(
  input: Pick<Category, 'name' | 'color' | 'icon'>,
): Promise<Category> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const category: Category = {
    id: createId(),
    name: normalizeCatalogName(input.name),
    color: input.color,
    icon: input.icon,
    sortOrder: Date.now(),
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await db.runAsync(
      `INSERT INTO categories (id, name, color, icon, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [category.id, category.name, category.color, category.icon, category.sortOrder, now, now],
    );
    return category;
  } catch (error) {
    throw new AppError(
      'Ya existe una categoría activa con ese nombre.',
      'DUPLICATE_CATEGORY',
      error,
    );
  }
}

export async function updateCategory(
  id: string,
  input: Pick<Category, 'name' | 'color' | 'icon'>,
): Promise<void> {
  const db = await getDatabase();
  try {
    await db.runAsync(
      'UPDATE categories SET name = ?, color = ?, icon = ?, updated_at = ? WHERE id = ?',
      [normalizeCatalogName(input.name), input.color, input.icon, new Date().toISOString(), id],
    );
  } catch (error) {
    throw new AppError(
      'Ya existe una categoría activa con ese nombre.',
      'DUPLICATE_CATEGORY',
      error,
    );
  }
}

export async function setCategoryArchived(id: string, archived: boolean): Promise<void> {
  const db = await getDatabase();
  await db.withExclusiveTransactionAsync(async (transaction) => {
    await transaction.runAsync(
      'UPDATE categories SET is_archived = ?, updated_at = ? WHERE id = ?',
      [archived ? 1 : 0, new Date().toISOString(), id],
    );
    if (archived) {
      await transaction.runAsync(
        'UPDATE activities SET is_archived = 1, updated_at = ? WHERE category_id = ?',
        [new Date().toISOString(), id],
      );
    }
  });
}

export async function createActivity(
  input: Pick<Activity, 'categoryId' | 'name' | 'description'>,
): Promise<Activity> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const activity: Activity = {
    id: createId(),
    categoryId: input.categoryId,
    name: normalizeCatalogName(input.name),
    description: input.description?.trim() || null,
    sortOrder: Date.now(),
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await db.runAsync(
      `INSERT INTO activities
       (id, category_id, name, description, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        activity.id,
        activity.categoryId,
        activity.name,
        activity.description,
        activity.sortOrder,
        now,
        now,
      ],
    );
    return activity;
  } catch (error) {
    throw new AppError(
      'Ya existe una actividad activa con ese nombre en la categoría.',
      'DUPLICATE_ACTIVITY',
      error,
    );
  }
}

export async function updateActivity(
  id: string,
  input: Pick<Activity, 'categoryId' | 'name' | 'description'>,
): Promise<void> {
  const db = await getDatabase();
  try {
    await db.runAsync(
      `UPDATE activities SET category_id = ?, name = ?, description = ?, updated_at = ? WHERE id = ?`,
      [
        input.categoryId,
        normalizeCatalogName(input.name),
        input.description?.trim() || null,
        new Date().toISOString(),
        id,
      ],
    );
  } catch (error) {
    throw new AppError(
      'Ya existe una actividad activa con ese nombre en la categoría.',
      'DUPLICATE_ACTIVITY',
      error,
    );
  }
}

export async function setActivityArchived(id: string, archived: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE activities SET is_archived = ?, updated_at = ? WHERE id = ?', [
    archived ? 1 : 0,
    new Date().toISOString(),
    id,
  ]);
}
