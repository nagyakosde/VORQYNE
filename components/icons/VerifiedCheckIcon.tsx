import React from 'react';
import { Ellipse, Path } from 'react-native-svg';
import type { IconShapeProps } from './types';

// Rétegelt ikonmodul: csak ez az egy ikon él ebben a fájlban.
// Hitelesített fiók jelvénye a Gemini-referencia szerint (2026-12-30):
// kék, hullámos szélű pecsét fehér pipával, arany gyűrű nélkül.
// A profilképen a jobb alsó sarokban ül. Név: verified-check
const GEMINI_SEAL_PATH = 'M24.00 3.50 C25.54 3.50 26.90 6.35 28.61 6.81 C30.32 7.26 32.92 5.48 34.25 6.25 C35.58 7.01 35.34 10.16 36.59 11.41 C37.84 12.66 40.99 12.42 41.75 13.75 C42.52 15.08 40.74 17.68 41.19 19.39 C41.65 21.10 44.50 22.46 44.50 24.00 C44.50 25.54 41.65 26.90 41.19 28.61 C40.74 30.32 42.52 32.92 41.75 34.25 C40.99 35.58 37.84 35.34 36.59 36.59 C35.34 37.84 35.58 40.99 34.25 41.75 C32.92 42.52 30.32 40.74 28.61 41.19 C26.90 41.65 25.54 44.50 24.00 44.50 C22.46 44.50 21.10 41.65 19.39 41.19 C17.68 40.74 15.08 42.52 13.75 41.75 C12.42 40.99 12.66 37.84 11.41 36.59 C10.16 35.34 7.01 35.58 6.25 34.25 C5.48 32.92 7.26 30.32 6.81 28.61 C6.35 26.90 3.50 25.54 3.50 24.00 C3.50 22.46 6.35 21.10 6.81 19.39 C7.26 17.68 5.48 15.08 6.25 13.75 C7.01 12.42 10.16 12.66 11.41 11.41 C12.66 10.16 12.42 7.01 13.75 6.25 C15.08 5.48 17.68 7.26 19.39 6.81 C21.10 6.35 22.46 3.50 24.00 3.50 Z';

export function VerifiedCheckIcon(_props: IconShapeProps) {
  return (<>
        <Path d={GEMINI_SEAL_PATH} fill="#0798E8" stroke="#35D6FF" strokeWidth="1.6" strokeLinejoin="round" />
        <Ellipse cx="17" cy="13" rx="9" ry="5" fill="#7CE7FF" opacity="0.42" transform="rotate(-24 17 13)" />
        <Path d="M15.5 24.5l6 6L33 18" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </>);
}
