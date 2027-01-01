import React from 'react';
import VorqynePatcherScreen from './components/VorqynePatcherScreen';

// BootGate-illesztés (előkészítő ág: feature/native-share, 2027-01-01):
// ez a fájl a `/` útvonal (az app/index.tsx ezt exportálja), vagyis az
// app indulási kapuja. Korábban itt a Claude-féle szárnyas-V
// betöltővideó futott teljes képernyőn, ál-lépéslistával és fix
// 10 mp-es minimummal, a háttérben valós OTA-ellenőrzéssel.
//
// Ákos új kérése (a Geminivel rögzített terv) ezt az indulási
// élményt váltja fel a VORQI-intrós, VALÓS folyamatot követő
// patcherre: a két indulási élmény így nem ütközik és nem fut
// egymás után — a patcher az egyetlen boot-képernyő, minden
// induláskor fut (a lépései: kapcsolódás → verzióellenőrzés →
// letöltés → indítás, akkor is, ha épp nincs frissítés), és Ákos
// szabálya megmarad: az app felülete csak az indulási animáció
// (és a valós ellenőrzés) után jelenik meg teljesen, a 10 mp-es
// minimumot a patcher minimális futásideje továbbra is tartja.
//
// A korábbi LoadingVideo asset a repóban marad, de a boot már nem
// használja.
export default function StartupScreen() {
  return <VorqynePatcherScreen />;
}
