import React, { createContext, useContext } from 'react';
import { applyThemeMode, type ThemeMode } from './theme';

// Három témamód törölve: minden felület az egyetlen Gemini dizájnt kapja,
// mentett régi választás nem írhatja felül.
applyThemeMode('vorqyne');
type AppTheme = { mode: ThemeMode; setMode: (m: ThemeMode) => Promise<void> };
const value: AppTheme = { mode: 'vorqyne', setMode: async () => { applyThemeMode('vorqyne'); } };
const Ctx = createContext<AppTheme>(value);
export function useAppTheme() { return useContext(Ctx); }
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
