/**
 * App design-system palette. Derived from assets/icon.png (navy house frame,
 * cream background, mustard drawer, sage plant, dusty-blue books).
 * See .claude/DESIGN.md for the rationale table.
 */
export const colors = {
  primary: '#2B3A55',
  primaryLight: 'rgba(43, 58, 85, 0.08)',
  background: '#FAF6EE',
  accent: '#E3A73E',
  secondary: '#8FA888',
  textPrimary: '#22283A',
  textMuted: '#6B7280',
  surface: '#FFFFFF',
  border: '#E7E1D3',
  googleBlue: '#4285F4',

  // Status/functional colors — hue is intentionally decoupled from brand
  // palette (universal meaning: delete/success/warning/AI/search-match).
  danger: '#ff4444',
  success: '#4CAF50',
  warning: '#FF9800',
  aiAccent: '#8B5CF6',
  aiAccentSoft: 'rgba(139, 92, 246, 0.15)',
  highlightExact: '#90EE90',
  highlightPartial: '#FFFF99',
} as const;
