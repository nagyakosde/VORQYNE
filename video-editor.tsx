import React, { useEffect, useState } from 'react';
import {
  SafeAreaView, View, Text, TouchableOpacity, Alert, ActivityIndicator,
  ScrollView, StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { C } from '@/lib/theme';

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export default function VideoEditorScreen() {
  const [videoUri, setVideoUri] = useState('');
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);
  const [playing, setPlaying] = useState(false);
  const player = useVideoPlayer(null, p => {
    p.loop = true;
    p.muted = false;
    p.playbackRate = 1;
  });

  useEffect(() => {
    if (!videoUri) return;
    try {
      player.replace(videoUri);
      player.loop = true;
      player.muted = muted;
      player.playbackRate = SPEEDS[speedIndex];
      player.play();
      setPlaying(true);
    } catch (error) {
      Alert.alert('Nem sikerült betölteni a videót', error instanceof Error ? error.message : 'Próbáld újra.');
    }
  }, [videoUri, player]);

  useEffect(() => {
    player.muted = muted;
  }, [muted, player]);

  useEffect(() => {
    player.playbackRate = SPEEDS[speedIndex];
  }, [speedIndex, player]);

  async function chooseVideo(fromCamera = false) {
    if (busy) return;
    setBusy(true);
    try {
      let result: ImagePicker.ImagePickerResult;
      if (fromCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Kameraengedély szükséges', 'A videó rögzítéséhez engedélyezd a kamera használatát.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['videos'],
          videoMaxDuration: 180,
          quality: 1,
        });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Galériaengedély szükséges', 'A videó kiválasztásához engedélyezd a galéria elérését.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['videos'],
          allowsMultipleSelection: false,
          quality: 1,
        });
      }
      if (!result.canceled && result.assets?.[0]) {
        setPlaying(false);
        setVideoUri(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Nem sikerült megnyitni', error instanceof Error ? error.message : 'Próbáld újra.');
    } finally {
      setBusy(false);
    }
  }

  function togglePlayback() {
    if (!videoUri) return;
    if (playing) {
      player.pause();
      setPlaying(false);
    } else {
      player.play();
      setPlaying(true);
    }
  }

  function continueToPublish() {
    if (!videoUri) {
      Alert.alert('Válassz videót', 'Először készíts vagy válassz ki egy videót.');
      return;
    }
    player.pause();
    router.push({
      pathname: '/publish',
      params: { assetUri: videoUri, mediaType: 'video' },
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.back} accessibilityRole="button" accessibilityLabel="Vissza">
          <Ionicons name="chevron-back" size={25} color={C.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>VORQYNE STUDIO</Text>
          <Text style={styles.title}>Videószerkesztő</Text>
        </View>
        <View style={styles.liveDot} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.intro}>Készítsd elő a videódat a közzétételhez.</Text>
        <Text style={styles.subIntro}>Válassz klipet, nézd vissza, állítsd be a lejátszást és a hangot.</Text>

        <View style={styles.previewFrame}>
          {videoUri ? (
            <>
              <VideoView
                player={player}
                style={styles.video}
                nativeControls={false}
                contentFit="contain"
              />
              <TouchableOpacity style={styles.playOverlay} onPress={togglePlayback} accessibilityRole="button" accessibilityLabel={playing ? 'Szünet' : 'Lejátszás'}>
                <Ionicons name={playing ? 'pause' : 'play'} size={30} color="#FFFFFF" />
              </TouchableOpacity>
              <View style={styles.previewTag}>
                <Ionicons name="sparkles" size={12} color="#D8C5FF" />
                <Text style={styles.previewTagText}>ELŐNÉZET</Text>
              </View>
            </>
          ) : (
            <View style={styles.emptyPreview}>
              <View style={styles.previewIcon}>
                <Ionicons name="film-outline" size={38} color={C.purple} />
              </View>
              <Text style={styles.emptyTitle}>A videód itt jelenik meg</Text>
              <Text style={styles.emptyText}>Válassz egy klipet a galériából, vagy készíts új felvételt.</Text>
            </View>
          )}
        </View>

        <View style={styles.sourceRow}>
          <TouchableOpacity style={styles.sourceButton} onPress={() => void chooseVideo(false)} disabled={busy}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="images-outline" size={20} color="#FFFFFF" />}
            <Text style={styles.sourceText}>Galéria</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.sourceButton, styles.cameraButton]} onPress={() => void chooseVideo(true)} disabled={busy}>
            <Ionicons name="videocam-outline" size={20} color="#FFFFFF" />
            <Text style={styles.sourceText}>Felvétel</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Lejátszási beállítások</Text>
        <View style={styles.settingCard}>
          <View style={styles.settingInfo}>
            <View style={styles.settingIcon}><Ionicons name="speedometer-outline" size={19} color={C.purple} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Lejátszási sebesség</Text>
              <Text style={styles.settingHint}>Az előnézet sebessége</Text>
            </View>
            <Text style={styles.settingValue}>{SPEEDS[speedIndex]}×</Text>
          </View>
          <View style={styles.speedRow}>
            {SPEEDS.map((speed, index) => (
              <TouchableOpacity
                key={speed}
                onPress={() => setSpeedIndex(index)}
                style={[styles.speedChip, speedIndex === index && styles.speedChipActive]}
              >
                <Text style={[styles.speedText, speedIndex === index && styles.speedTextActive]}>{speed}×</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.settingDivider} />
          <TouchableOpacity style={styles.settingInfo} onPress={() => setMuted(value => !value)} activeOpacity={0.75}>
            <View style={styles.settingIcon}><Ionicons name={muted ? 'volume-mute-outline' : 'volume-high-outline'} size={19} color={C.purple} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.settingTitle}>Eredeti videóhang</Text>
              <Text style={styles.settingHint}>{muted ? 'Némítva az előnézetben' : 'Az eredeti hang lejátszása'}</Text>
            </View>
            <View style={[styles.toggle, !muted && styles.toggleOn]}>
              <View style={[styles.toggleKnob, !muted && styles.toggleKnobOn]} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.notice}>
          <Ionicons name="information-circle-outline" size={19} color="#A78BFA" />
          <Text style={styles.noticeText}>Ez a verzió a videó kiválasztását, előnézetét, sebesség- és hangerőbeállítását kezeli. A tényleges képkocka-vágás, filterek, effektek és zenesáv exportja külön natív videófeldolgozó modult igényel; ezeket nem jelöljük késznek, amíg az export nem működik.</Text>
        </View>

        <TouchableOpacity style={[styles.publishButton, !videoUri && styles.publishDisabled]} onPress={continueToPublish} disabled={!videoUri}>
          <Text style={styles.publishText}>TOVÁBB A KÖZZÉTÉTELHEZ</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.line },
  back: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.panel, marginRight: 10 },
  eyebrow: { color: C.purple, fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  title: { color: C.white, fontSize: 19, fontWeight: '900', marginTop: 2 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#42D9F5' },
  content: { padding: 18, paddingBottom: 40 },
  intro: { color: C.white, fontSize: 22, fontWeight: '900', marginTop: 3 },
  subIntro: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 18 },
  previewFrame: { height: 390, borderRadius: 24, overflow: 'hidden', backgroundColor: '#050811', borderWidth: 1, borderColor: '#463064', justifyContent: 'center' },
  video: { width: '100%', height: '100%' },
  emptyPreview: { alignItems: 'center', paddingHorizontal: 28 },
  previewIcon: { width: 76, height: 76, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: '#281A43', borderWidth: 1, borderColor: '#7650A8', marginBottom: 18 },
  emptyTitle: { color: C.white, fontSize: 17, fontWeight: '900' },
  emptyText: { color: C.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 7 },
  playOverlay: { position: 'absolute', alignSelf: 'center', width: 64, height: 64, borderRadius: 32, backgroundColor: '#17112BCC', borderWidth: 1, borderColor: '#A78BFA', alignItems: 'center', justifyContent: 'center' },
  previewTag: { position: 'absolute', top: 13, left: 13, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, backgroundColor: '#17112BCC' },
  previewTagText: { color: '#E8DDFF', fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  sourceRow: { flexDirection: 'row', gap: 10, marginTop: 13 },
  sourceButton: { flex: 1, height: 51, borderRadius: 16, backgroundColor: '#6336A8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  cameraButton: { backgroundColor: '#1C2940', borderWidth: 1, borderColor: '#53658A' },
  sourceText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  sectionTitle: { color: C.white, fontSize: 16, fontWeight: '900', marginTop: 25, marginBottom: 11 },
  settingCard: { backgroundColor: C.panel, borderWidth: 1, borderColor: C.line, borderRadius: 20, padding: 15 },
  settingInfo: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  settingIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: '#30204A', alignItems: 'center', justifyContent: 'center' },
  settingTitle: { color: C.white, fontSize: 14, fontWeight: '800' },
  settingHint: { color: C.muted, fontSize: 11, marginTop: 3 },
  settingValue: { color: '#D8C5FF', fontSize: 15, fontWeight: '900' },
  speedRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  speedChip: { flex: 1, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B1020', borderWidth: 1, borderColor: C.line },
  speedChipActive: { backgroundColor: '#6336A8', borderColor: '#A78BFA' },
  speedText: { color: C.muted, fontSize: 12, fontWeight: '800' },
  speedTextActive: { color: '#FFFFFF' },
  settingDivider: { height: 1, backgroundColor: C.line, marginVertical: 14 },
  toggle: { width: 43, height: 25, borderRadius: 13, backgroundColor: '#3A4050', padding: 3, justifyContent: 'center' },
  toggleOn: { backgroundColor: '#7546C5' },
  toggleKnob: { width: 19, height: 19, borderRadius: 10, backgroundColor: '#FFFFFF' },
  toggleKnobOn: { alignSelf: 'flex-end' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, backgroundColor: '#1B1730', borderWidth: 1, borderColor: '#4E3974', borderRadius: 15, padding: 13, marginTop: 16 },
  noticeText: { color: '#C8C0D9', fontSize: 11, lineHeight: 17, flex: 1 },
  publishButton: { height: 55, borderRadius: 17, backgroundColor: '#7546C5', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 18 },
  publishDisabled: { opacity: 0.4 },
  publishText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', letterSpacing: 0.6 },
});
