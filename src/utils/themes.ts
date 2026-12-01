export type AppThemeId =
  | 'azul-grade'
  | 'preto-ouro'
  | 'esmeralda'
  | 'chumbo-laranja'
  | 'indigo-violeta'
  | 'oceano-ciano';

export interface AppThemeOption {
  id: AppThemeId;
  name: string;
  subtitle: string;
  canvasColor: string;
  accentColor: string;
}

export const APP_THEMES: AppThemeOption[] = [
  {
    id: 'azul-grade',
    name: 'Azul Grade & Ouro',
    subtitle: 'Azul-marinho com amarelo',
    canvasColor: '#0B1426',
    accentColor: '#FACC15',
  },
  {
    id: 'preto-ouro',
    name: 'Preto Ônix & Ouro',
    subtitle: 'Preto clássico com amarelo',
    canvasColor: '#09090B',
    accentColor: '#FACC15',
  },
  {
    id: 'esmeralda',
    name: 'Verde & Esmeralda',
    subtitle: 'Petróleo escuro com menta',
    canvasColor: '#061816',
    accentColor: '#34D399',
  },
  {
    id: 'chumbo-laranja',
    name: 'Grafite & Laranja',
    subtitle: 'Cinza aço com âmbar',
    canvasColor: '#111318',
    accentColor: '#FB923C',
  },
  {
    id: 'indigo-violeta',
    name: 'Índigo & Violeta',
    subtitle: 'Roxo profundo com lavanda',
    canvasColor: '#100E24',
    accentColor: '#A78BFA',
  },
  {
    id: 'oceano-ciano',
    name: 'Oceano & Ciano',
    subtitle: 'Azul profundo com ciano',
    canvasColor: '#061826',
    accentColor: '#38BDF8',
  },
];

const THEME_STORAGE_KEY = 'ale_pinturas_app_theme_v1';

export function loadSavedTheme(): AppThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw && APP_THEMES.some((t) => t.id === raw)) {
      return raw as AppThemeId;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'azul-grade';
}

export function applyAppTheme(themeId: AppThemeId): void {
  const theme = APP_THEMES.find((t) => t.id === themeId) || APP_THEMES[0];
  document.documentElement.setAttribute('data-theme', theme.id);

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme.canvasColor);
  }

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage quota errors
  }
}
