export const BRAND = {
  name: 'Pulso',
  androidPackage: 'com.ticonsky.pulso',
  accent: '#6366F1',
  databaseName: 'pulso.db',
  version: '1.2.0',
  backupVersion: 2 as const,
} as const;

export const CATEGORY_COLORS = [
  '#6366F1',
  '#14B8A6',
  '#F59E0B',
  '#F43F5E',
  '#8B5CF6',
  '#06B6D4',
  '#84CC16',
  '#A3A3A3',
] as const;

export const CATEGORY_ICONS = [
  'book-outline',
  'briefcase-outline',
  'barbell-outline',
  'person-outline',
  'code-slash-outline',
  'game-controller-outline',
  'heart-outline',
  'ellipsis-horizontal-outline',
] as const;
