import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function Splash({ children }: { children: React.ReactNode }) {
  const [done, setDone] = useState(false);
  const show = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(show, { toValue: 1, duration: 1200, useNativeDriver: true }).start(() => setDone(true));
  }, []);
  if (done) return <GestureHandlerRootView style={{ flex: 1 }}>{children}</GestureHandlerRootView>;
  return (
    <View style={s.screen}>
      <Animated.View style={{ transform: [{ rotate: show.interpolate({ inputRange: [0, 1], outputRange: ['-180deg', '0deg'] }) }, { scale: show }] }}>
        <LinearGradient colors={['#e8b86d', '#8a4b32']} style={s.mark}>
          <Ionicons name="shirt" size={56} color="#fff" />
        </LinearGradient>
      </Animated.View>
      <Animated.Text style={[s.logo, { opacity: show, transform: [{ scale: show.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]}>
        VirtualFit AI
      </Animated.Text>
      <ActivityIndicator color="#e8b86d" />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b1020', alignItems: 'center', justifyContent: 'center', gap: 24 },
  mark: { width: 112, height: 112, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  logo: { color: '#fff', fontSize: 40, fontWeight: '800' },
});
