import type { ReactElement } from 'react';
import type { IconTone } from './tokens';

export type { IconTone };

export type PremiumIconName =
  | 'heart' | 'comment' | 'bookmark' | 'share' | 'edit' | 'search'
  | 'home' | 'compass' | 'play' | 'profile' | 'plus';

// Minden ikonmodul ezt a felületet kapja: a keretréteg adja a
// gradiens-kitöltést (fill) és a részletszínt (detail), az ikon
// csak a saját geometriáját rajzolja.
export type IconShapeProps = {
  fill: string;
  detail: string;
  variant?: string;
};

export type IconShapeComponent = (props: IconShapeProps) => ReactElement;
