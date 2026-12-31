export const OWNER_FRAME_ID: string;
export const OWNER_FRAME_COLORS: string[];
export const OWNER_FRAME_ROTATION_MS: number;
export function resolveAvatarFrameId(role?: string | null, frameId?: string | null): string;
export function isOwnerFrameId(frameId?: string | null): boolean;
export function ownerFrameMetrics(size: number): {
  size: number;
  compact: boolean;
  outerGlowPadding: number;
  ringStroke: number;
  glowOpacityMin: number;
  glowOpacityMax: number;
  pulseMin: number;
  pulseMax: number;
  rotationMs: number;
};
export function ownerFrameColorAtAngle(angle: number): string;
