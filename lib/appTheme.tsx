import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DeviceEventEmitter, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { applyThemeMode, getThemeMode, isThemeMode, THEME_CHANGED_EVENT, THEME_STORAGE_KEY, THEME_DESIGN_VERSION_KEY, THEME_DESIGN_VERSION, type ThemeMode } from './theme';

type AppTheme = { mode: ThemeMode; setMode: (m: ThemeMode) => Promise<void> };
const Ctx = createContext<AppTheme>({ mode: 'vorqyne', setMode: async () => {} });

export function useAppTheme() { return useContext(Ctx); }

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getThemeMode());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    const fallback = setTimeout(() => { if (alive) setReady(true); }, 900);
    AsyncStorage.multiGet([THEME_STORAGE_KEY, THEME_DESIGN_VERSION_KEY])
      .then(async entries => {
        if (!alive) return;
        const savedMode = entries[0]?.[1];
        const savedDesign = entries[1]?.[1];
        // Gemini rollout: a previously saved light/dark choice must not hide
        // the new design. Force VORQYNE once; later user choices persist.
        if (savedDesign !== THEME_DESIGN_VERSION) {
          applyThemeMode('vorqyne');
          setModeState('vorqyne');
          await AsyncStorage.multiSet([
            [THEME_STORAGE_KEY, 'vorqyne'],
            [THEME_DESIGN_VERSION_KEY, THEME_DESIGN_VERSION],
          ]);
        } else if (isThemeMode(savedMode)) {
          applyThemeMode(savedMode);
          setModeState(savedMode);
        }
      })
      .catch(() => {})
      .finally(() => { if (alive) { clearTimeout(fallback); setReady(true); } });
    return () => { alive = false; clearTimeout(fallback); };
  }, []);

  const setMode = useCallback(async (m: ThemeMode) => {
    applyThemeMode(m);
    setModeState(m);
    DeviceEventEmitter.emit(THEME_CHANGED_EVENT, m);
    await AsyncStorage.setItem(THEME_STORAGE_KEY, m);
  }, []);

  if (!ready) return <View style={{ flex: 1, backgroundColor: '#050610' }} />;
  return <Ctx.Provider value={{ mode, setMode }}>{children}</Ctx.Provider>;
}
