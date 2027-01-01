export const INSTAGRAM_PACKAGE: string;
export const TIKTOK_PACKAGES: string[];
export type NativeShareRoute = 'instagram-single' | 'tiktok-targeted' | 'system';
export function nativeShareRoute(
  kind: string,
  caps: { rnShare: boolean; targeted: boolean; hasImage: boolean },
): NativeShareRoute;
export function buildInstagramShareOptions(base64: string): {
  social: string;
  url: string;
  type: string;
};
export function shareCardNatively(
  kind: 'instagram' | 'tiktok',
  base64: string | null | undefined,
): Promise<boolean>;
