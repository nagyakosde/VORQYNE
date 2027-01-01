// VORQYNE patcher — a lib/patcher.js típusdeklarációi.
export interface PatcherStep {
  key: 'connection' | 'version' | 'download' | 'launch';
  label: string;
  from: number;
  to: number;
}

export declare const PATCHER_STEPS: PatcherStep[];
export declare const PATCHER_CONNECTION_TIMEOUT_MS: number;
export declare const PATCHER_RETRY_DELAYS_MS: number[];
export declare const PATCHER_UNKNOWN_DOWNLOAD_CAP: number;
export declare const PATCHER_NO_UPDATE_GLIDE_MS: number;
export declare const PATCHER_COMPLETE_FADE_MS: number;
export declare const PATCHER_MIN_DURATION_MS: number;
export declare const PATCHER_INTRO_BASE_VOLUME: number;
export declare const PATCHER_TICK_MS: number;
export declare const PATCHER_BAR_HEAD_SEC: number;
export declare const PATCHER_BAR_FINALE_SEC: number;
export declare const PATCHER_BAR_VIDEO_DURATION_SEC: number;

export declare function patcherBarTimeForPercent(percent: number, durationSec: number): number;

export declare const PATCHER_BAR_RATE_MIN: number;
export declare const PATCHER_BAR_RATE_ULTRA_MIN: number;
export declare const PATCHER_BAR_RATE_MAX: number;
export declare const PATCHER_BAR_SEEK_AHEAD_SEC: number;
export declare const PATCHER_BAR_SEEK_BACK_SEC: number;
export declare const PATCHER_BAR_AHEAD_HOLD_SEC: number;
export declare const PATCHER_BAR_CONVERGE_TAU_SEC: number;
export declare const PATCHER_BAR_RATE_TAU_SEC: number;

export interface PatcherBarFollowerState {
  rate: number;
  targetVel: number;
  lastTargetSec: number | null;
}

export interface PatcherBarFollowerInput {
  positionSec: number;
  targetSec: number;
  fillEndSec: number;
  dtSec: number;
}

export interface PatcherBarFollowerOutput {
  rate: number;
  seekTo: number | null;
  hold: boolean;
  state: PatcherBarFollowerState;
}

export declare function patcherBarFollowerInit(): PatcherBarFollowerState;
export declare function patcherBarFollowerStep(
  state: PatcherBarFollowerState,
  input: PatcherBarFollowerInput,
): PatcherBarFollowerOutput;
export declare function patcherStepDetail(
  stepKey: string,
  status: string,
  ctx?: { downloadRatio?: number | null },
): string | null;

export declare function patcherStepRange(key: string): PatcherStep | null;
export declare function patcherKnownDownloadPercent(ratio: number): number;
export declare function patcherUnknownDownloadPercent(downloadedMB: number): number;
export declare function patcherDownloadPercent(downloaded: number, total: number): number;
export declare function patcherMonotonic(previous: number, next: number): number;
export declare function patcherCreep(current: number, cap: number): number;
export declare function patcherFadeVolume(baseVolume: number, fadeProgress: number): number;
export declare function patcherWithTimeout<T>(
  promise: PromiseLike<T>,
  ms: number,
  delay?: (ms: number) => Promise<void>,
): Promise<T>;

export type PatcherStepStatus = 'pending' | 'active' | 'done' | 'error';

export interface PatcherState {
  percent: number;
  stepIndex: number;
  stepKey: string;
  statuses: PatcherStepStatus[];
  phase: 'running' | 'error' | 'done';
  downloadRatio?: number | null;
  errorStep?: string;
  canEnterOffline?: boolean;
}

export interface PatcherDeps {
  ping: () => Promise<void>;
  checkUpdate: () => Promise<{ isAvailable: boolean }>;
  downloadUpdate: (
    onProgress: (downloaded: number, total: number) => void,
  ) => Promise<{ isNew: boolean }>;
  hasLocalSession: () => Promise<boolean>;
  warmUp: () => Promise<{ hasSession: boolean }>;
  delay?: (ms: number) => Promise<void>;
  now?: () => number;
}

export type PatcherResult =
  | { outcome: 'done'; updateDownloaded: boolean; hasSession: boolean }
  | { outcome: 'error'; step: string; canEnterOffline: boolean };

export declare function runPatcher(
  deps: PatcherDeps,
  emit: (state: PatcherState) => void,
): Promise<PatcherResult>;
