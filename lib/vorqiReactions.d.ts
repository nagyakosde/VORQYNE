export type VorqiReactionStateName =
  | 'enter'
  | 'idle'
  | 'listening'
  | 'responding'
  | 'yawn'
  | 'pingpong'
  | 'reading';

export type VorqiReactionEventName =
  | 'MOUNT'
  | 'CLIP_ENDED'
  | 'IDLE_TIMEOUT'
  | 'TYPING_START'
  | 'TYPING_STOP'
  | 'RESPONSE_START'
  | 'RESPONSE_DONE';

export declare const VorqiReactionState: Readonly<Record<'ENTER' | 'IDLE' | 'LISTENING' | 'RESPONDING' | 'YAWN' | 'PINGPONG' | 'READING', VorqiReactionStateName>>;
export declare const VorqiReactionEvent: Readonly<Record<VorqiReactionEventName, VorqiReactionEventName>>;
export declare const VORQI_IDLE_TO_YAWN_MS: number;
export declare const VORQI_MIN_RESPONDING_MS: number;
export declare function vorqiRespondingReleaseDelayMs(
  startedAtMs: number,
  nowMs: number,
  generating: boolean,
): number | null;
export declare const VORQI_REACTION_CLIP_KEYS: Readonly<Record<VorqiReactionStateName, string>>;
export declare function isLoopingReaction(state: VorqiReactionStateName): boolean;
export declare function nextVorqiReaction(state: VorqiReactionStateName, event: VorqiReactionEventName, idleCycle?: number): VorqiReactionStateName;
export declare function createVorqiReactionMachine(
  onChange?: (state: VorqiReactionStateName) => void,
): {
  readonly state: VorqiReactionStateName;
  dispatch(event: VorqiReactionEventName): VorqiReactionStateName;
};
