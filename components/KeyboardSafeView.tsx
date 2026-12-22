import React, { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ViewStyle } from 'react-native';

/**
 * Egységes billentyűzet-kezelés az egész appban.
 * Ákos kérése: ahol írni lehet, az írómező és a küldés/akció gomb
 * látszódjon a billentyűzet felett, bezáráskor álljon vissza.
 * Androidon (edge-to-edge) és iOS-en is 'padding' viselkedés kell,
 * különben a billentyűzet rátakar az alsó írósávra.
 */
export function KeyboardSafeView({ children, style, keyboardVerticalOffset = 0 }: { children: React.ReactNode; style?: ViewStyle; keyboardVerticalOffset?: number }) {
  return (
    <KeyboardAvoidingView style={[{ flex: 1 }, style]} behavior="padding" keyboardVerticalOffset={keyboardVerticalOffset}>
      {children}
    </KeyboardAvoidingView>
  );
}

/** Abszolút pozicionált írósávokhoz (LIVE chat): a billentyűzet magassága. */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => setHeight(e.endCoordinates?.height ?? 0));
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return height;
}
