import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { C } from '@/lib/theme';
import { addUsageMinute, isNightRest, loadUsageMinutes, loadWellbeing } from '@/lib/wellbeing';

// Gentle, dismissible break reminders. Never blocks exit or content access:
// the user can always continue with one tap (no dark patterns).
export default function WellbeingGuard() {
  const [message, setMessage] = useState('');
  const sessionMinutes = useRef(0);
  const shownFor = useRef<Set<string>>(new Set());

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      sessionMinutes.current += 1;
      const settings = await loadWellbeing();
      const todayMinutes = await addUsageMinute();
      if (!alive) return;
      const show = (key: string, text: string) => {
        if (!shownFor.current.has(key)) { shownFor.current.add(key); setMessage(text); }
      };
      if (settings.screenTimeLimitMin > 0 && todayMinutes >= settings.screenTimeLimitMin) {
        show('daily-limit', `Elérted a saját napi képernyőidő-célodat (${settings.screenTimeLimitMin} perc). Szeretnél szünetet tartani?`);
      } else if (settings.reminderIntervalMin > 0 && sessionMinutes.current > 0 && sessionMinutes.current % settings.reminderIntervalMin === 0) {
        show(`break-${sessionMinutes.current}`, `Már ${sessionMinutes.current} perce használod folyamatosan a VORQYNE-t. Egy rövid szünet jót tehet.`);
      } else if (isNightRest(settings)) {
        show('night-rest', 'Éjszakai pihenőidőd van beállítva. A pihenés is fontos.');
      }
    };
    // Seed today's counter display without counting a minute immediately.
    void loadUsageMinutes();
    const timer = setInterval(() => { void tick(); }, 60000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  if (!message) return null;
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: 96, zIndex: 9998, borderRadius: 18, padding: 16, backgroundColor: '#1B1230F2', borderWidth: 1, borderColor: '#7C3AED' }}>
      <Text style={{ color: C.white, fontWeight: '900', fontSize: 14 }}>Szünetemlékeztető</Text>
      <Text style={{ color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }}>{message}</Text>
      <TouchableOpacity onPress={() => setMessage('')} activeOpacity={0.85} style={{ marginTop: 12, borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: '#7C3AED' }}>
        <Text style={{ color: 'white', fontWeight: '900' }}>Értem, folytatom</Text>
      </TouchableOpacity>
    </View>
  );
}
