export declare const FRAME_SELECTED_KEY: string;
export declare function getCachedFrame(userId?: string | null): string;
export declare function hasFrameCache(userId?: string | null): boolean;
export declare function setFrameForUser(userId: string | null | undefined, frameId?: string | null): string;
export declare function subscribeFrameChanges(listener: (userId: string, frameId: string) => void): () => void;
export declare function resolveFrameId(dbFrameId?: string | null, localFrameId?: string | null): string;
