import React, { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { API, session } from '../screens/Studio';
import type { G } from '../store';

export const src = (g: G) => ({ uri: `${API}/api/garments/${g.id}/image`, headers: { Authorization: `Bearer ${session.token}` } });

// Unmounts its content when the tab is left, so the camera stops and lists reload
export function Focused({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  useFocusEffect(useCallback(() => { setOn(true); return () => setOn(false); }, []));
  return <View style={s.screen}>{on && children}</View>;
}

export function Chips({ list, value, set }: { list: string[]; value: string; set: (v: string) => void }) {
  return (
    <View style={s.wrap}>
      {list.map(x => <Pressable key={x} onPress={() => set(x)} style={[s.chip, x === value && s.on]}><Text style={s.text}>{x}</Text></Pressable>)}
    </View>
  );
}

export function Card({ g, onPress, width }: { g: G; onPress: () => void; width: number | `${number}%` }) {
  return (
    <Animated.View entering={FadeInUp.duration(450)} style={{ width }}>
    <Pressable style={{ gap: 6 }} onPress={onPress}>
      <Image source={src(g)} style={s.thumb} />
      <Text style={s.text} numberOfLines={1}>{g.name}</Text>
    </Pressable>
    </Animated.View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b1020' },
  body: { padding: 20, gap: 12 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  text: { color: '#c9cfdd' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  on: { backgroundColor: '#b98a45' },
  thumb: { width: '100%', aspectRatio: 3 / 4, borderRadius: 16 },
  big: { width: '100%', aspectRatio: 3 / 4 },
  input: { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', color: '#fff', borderRadius: 12, padding: 14 },
});
