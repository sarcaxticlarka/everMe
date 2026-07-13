const tintColorLight = '#6366F1'; // Electric Indigo
const tintColorDark = '#818CF8';  // Light Indigo

export default {
  light: {
    text: '#0F172A',         // Slate 900
    textSecondary: '#64748B', // Slate 500
    background: '#F8FAFC',    // Slate 50
    card: '#FFFFFF',
    border: '#E2E8F0',        // Slate 200
    tint: tintColorLight,
    tabIconDefault: '#94A3B8',
    tabIconSelected: tintColorLight,
    accent: '#10B981',       // Emerald 500
    error: '#EF4444',        // Red 500
    warning: '#F59E0B',      // Amber 500
    info: '#3B82F6',         // Blue 500
  },
  dark: {
    text: '#F8FAFC',         // Slate 50
    textSecondary: '#94A3B8', // Slate 400
    background: '#0F172A',    // Slate 900
    card: '#1E293B',          // Slate 800
    border: '#334155',        // Slate 700
    tint: tintColorDark,
    tabIconDefault: '#64748B',
    tabIconSelected: tintColorDark,
    accent: '#34D399',       // Emerald 400
    error: '#F87171',        // Red 400
    warning: '#FBBF24',      // Amber 400
    info: '#60A5FA',         // Blue 400
  },
};
export type ColorsType = typeof import('./Colors').default;
export type ColorThemeType = typeof import('./Colors').default.light;
export const EverMeColors = {
  indigo: '#6366F1',
  emerald: '#10B981',
  rose: '#F43F5E',
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate800: '#1E293B',
  slate900: '#0F172A',
  glassDark: 'rgba(30, 41, 59, 0.7)',
  glassLight: 'rgba(255, 255, 255, 0.8)',
};
