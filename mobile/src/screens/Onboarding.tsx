import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { Button } from './Studio';

const SLIDES = [
  { icon: 'shirt', title: 'Pick an outfit', text: 'Browse the catalog or add your own clothes.' },
  { icon: 'camera', title: 'Show yourself', text: 'The camera is used only when you open Live or choose to take a photo.' },
  { icon: 'sparkles', title: 'See the look', text: 'Preview it live, or generate a try-on image you can save and share.' },
] as const;

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const step = (d: number) => setI(n => Math.max(0, Math.min(SLIDES.length - 1, n + d)));
  const swipe = Gesture.Pan().runOnJS(true).onEnd(e => {
    if (Math.abs(e.translationX) > 50) step(e.translationX < 0 ? 1 : -1);
  });
  const slide = SLIDES[i];

  return (
    <GestureDetector gesture={swipe}>
      <View style={s.screen}>
        <Animated.View key={i} entering={FadeInRight} style={s.slide}>
          <LinearGradient colors={['#e8b86d', '#8a4b32']} style={s.art}>
            <Ionicons name={slide.icon} size={96} color="#fff" />
          </LinearGradient>
          <Text style={s.title}>{slide.title}</Text>
          <Text style={s.text}>{slide.text}</Text>
        </Animated.View>
        <View style={s.dots}>
          {SLIDES.map((_, n) => <View key={n} style={[s.dot, n === i && s.dotOn]} />)}
        </View>
        <Button title={i === SLIDES.length - 1 ? 'Get started' : 'Next'} onPress={() => (i === SLIDES.length - 1 ? onDone() : step(1))} />
      </View>
    </GestureDetector>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, padding: 24, gap: 24, justifyContent: 'center' },
  slide: { alignItems: 'center', gap: 16 },
  art: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 30, fontWeight: '800', textAlign: 'center' },
  text: { color: '#c9cfdd', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#333b5c' },
  dotOn: { width: 24, backgroundColor: '#e8b86d' },
});
