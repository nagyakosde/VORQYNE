export function parseFeatureFlag(value: unknown, defaultValue?: boolean): boolean;
export const VORQI_BG_ENABLED: boolean;
export const VEYRA_FOTEL_ENABLED: boolean;
export function featureDisabledResult(feature: string): { ok: false; disabled: true; feature: string; error: string; synced: number };
