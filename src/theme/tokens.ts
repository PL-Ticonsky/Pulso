export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 4, md: 8, lg: 8, pill: 999 } as const;

export const lightColors = {
  background: '#F5F5F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EEEEEE',
  surfaceInteractive: '#FAFAFA',
  surfaceElevated: '#FFFFFF',
  text: '#050505',
  textSecondary: '#262626',
  textMuted: '#525252',
  border: '#D4D4D4',
  borderActive: '#737373',
  accent: '#050505',
  accentText: '#FFFFFF',
  danger: '#E11D48',
  dangerText: '#FFFFFF',
  success: '#0F766E',
  overlay: '#00000077',
} as const;

export const darkColors = {
  background: '#000000',
  surface: '#050505',
  surfaceMuted: '#0A0A0A',
  surfaceInteractive: '#0A0A0A',
  surfaceElevated: '#131313',
  text: '#FFFFFF',
  textSecondary: '#C4C7C8',
  textMuted: '#8E9192',
  border: '#1A1A1A',
  borderActive: '#333333',
  accent: '#FFFFFF',
  accentText: '#000000',
  danger: '#FFB4AB',
  dangerText: '#690005',
  success: '#14B8A6',
  overlay: '#000000AA',
} as const;

export type AppColors = typeof lightColors | typeof darkColors;
