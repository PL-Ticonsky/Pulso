import { AppError } from '@/utils/errors';

export function normalizeCatalogName(name: string): string {
  const value = name.trim().replace(/\s+/g, ' ');
  if (!value) throw new AppError('El nombre no puede estar vacío.', 'EMPTY_NAME');
  return value;
}
