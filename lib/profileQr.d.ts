export const QR_ERROR_CORRECTION: string;
export const QR_QUIET_ZONE: number;
export function buildProfileLink(
  createUrl: (path: string, options?: { queryParams?: Record<string, string> }) => string,
  userId: string,
): string;
export function getQrMatrix(text: string): { size: number; data: ArrayLike<number> } | null;
export function qrModulesToPath(size: number, data: ArrayLike<number>, quiet?: number): string;
export function qrGridSize(size: number, quiet?: number): number;
