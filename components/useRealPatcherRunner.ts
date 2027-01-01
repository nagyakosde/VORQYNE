import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Updates from 'expo-updates';
import { supabase } from '../supabase';
import {
  runPatcher,
  patcherWithTimeout,
  PATCHER_CONNECTION_TIMEOUT_MS,
  type PatcherResult,
  type PatcherState,
} from '../lib/patcher';

// useRealPatcherRunner — a lib/patcher.js tiszta futtatójának valós
// bekötése (előkészítő ág: feature/native-share; Ákos + Gemini terv,
// 2027-01-01). A lépések tényleges munkát végeznek:
//   connection: Supabase-lekérdezés 3 mp időkorláttal (health ping)
//   version:    Updates.checkForUpdateAsync()
//   download:   Updates.fetchUpdateAsync(), a haladás az
//               Updates.useUpdates().downloadProgress (0..1) valós
//               arányából jön, lekérdezéses híddal
//   launch:     helyi session ellenőrzése (getSession)
// OTA nélküli környezetben (Expo Go / fejlesztői build) a verzió-
// ellenőrzés „nincs frissítés" eredménnyel fut le, ahogy a korábbi
// StartupScreen is tette.
export function useRealPatcherRunner() {
  const updates = Updates.useUpdates();
  const downloadRatioRef = useRef(0);
  const [state, setState] = useState<PatcherState | null>(null);
  const [result, setResult] = useState<PatcherResult | null>(null);
  const runIdRef = useRef(0);

  useEffect(() => {
    if (typeof updates.downloadProgress === 'number') {
      downloadRatioRef.current = updates.downloadProgress;
    }
  }, [updates.downloadProgress]);

  const start = useCallback(() => {
    const runId = ++runIdRef.current;
    setResult(null);
    setState(null);

    const deps = {
      ping: async () => {
        const result = await patcherWithTimeout(
          Promise.resolve(supabase.from('profiles').select('id').limit(1)),
          PATCHER_CONNECTION_TIMEOUT_MS,
        );
        const error = (result as { error?: unknown } | null)?.error;
        if (error) throw error;
      },
      checkUpdate: async () => {
        if (Platform.OS !== 'android' || !Updates.isEnabled) return { isAvailable: false };
        const res = await Updates.checkForUpdateAsync();
        return { isAvailable: !!res.isAvailable };
      },
      downloadUpdate: (onProgress: (downloaded: number, total: number) => void) => {
        downloadRatioRef.current = 0;
        const poll = setInterval(() => {
          onProgress(downloadRatioRef.current, 1);
        }, 120);
        return Updates.fetchUpdateAsync()
          .then((res) => {
            onProgress(1, 1);
            return { isNew: !!res.isNew };
          })
          .finally(() => clearInterval(poll));
      },
      hasLocalSession: async () => {
        const { data } = await supabase.auth.getSession();
        return !!data.session;
      },
      warmUp: async () => {
        const { data } = await supabase.auth.getSession();
        return { hasSession: !!data.session };
      },
    };

    void runPatcher(deps, (s) => {
      if (runIdRef.current === runId) setState(s);
    }).then((r) => {
      if (runIdRef.current === runId) setResult(r);
    });
  }, []);

  useEffect(() => {
    start();
  }, [start]);

  return { state, result, retry: start };
}
