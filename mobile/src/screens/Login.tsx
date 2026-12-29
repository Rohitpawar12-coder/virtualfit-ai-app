import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Button, call } from './Studio';
import { useAuth } from '../store/auth';

function Orb({ size, x, y, time, color }: { size: number; x: number; y: number; time: number; color: string }) {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: time, easing: Easing.inOut(Easing.sin) }), -1, true); }, []);
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: t.value * 60 }, { translateX: t.value * 30 }, { scale: 1 + t.value * 0.25 }] }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.18 }, move]} />;
}

export default function Login() {
  const { signIn } = useAuth();
  const [isNew, setNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  const submit = async () => {
    setBusy(true);
    try {
      const { token } = await call(`/api/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      await signIn(token);
    } catch (e) {
      Alert.alert('Could not sign in', (e as Error).message);
      setBusy(false);
    }
  };
  const field = (k: keyof typeof form, label: string, delay: number) => (
    <Animated.View entering={FadeInDown.delay(delay).springify()}>
      <TextInput style={s.input} placeholder={label} placeholderTextColor="#7d869c" autoCapitalize={k === 'name' ? 'words' : 'none'}
        keyboardType={k === 'email' ? 'email-address' : 'default'} secureTextEntry={k === 'password'}
        value={form[k]} onChangeText={v => setForm({ ...form, [k]: v })} />
    </Animated.View>
  );

  return (
    <LinearGradient colors={['#0b1020', '#171c33']} style={s.fill}>
      <Orb size={260} x={-90} y={-60} time={4200} color="#e8b86d" />
      <Orb size={220} x={220} y={480} time={5200} color="#d97757" />
      <KeyboardAvoidingView behavior="padding" style={s.fill}>
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <Animated.Text entering={FadeInDown.springify()} style={s.logo}>VirtualFit AI</Animated.Text>
          <Animated.Text entering={FadeInDown.delay(100)} style={s.text}>{isNew ? 'Create your private wardrobe' : 'Welcome back'}</Animated.Text>
          {isNew && field('name', 'Name', 150)}
          {field('email', 'Email', 220)}
          {field('password', 'Password (8 or more characters)', 290)}
          <Animated.View entering={FadeInDown.delay(360).springify()} style={{ gap: 12 }}>
            {busy ? <ActivityIndicator color="#e8b86d" size="large" /> : <Button title={isNew ? 'Create account' : 'Log in'} onPress={submit} off={!form.email || !form.password} />}
            <Text style={s.link} onPress={() => setNew(!isNew)}>{isNew ? 'Already have an account? Log in' : 'New here? Create an account'}</Text>
          </Animated.View>
          <View />
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  body: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 },
  logo: { color: '#e8b86d', fontSize: 40, fontWeight: '900', textAlign: 'center' },
  text: { color: '#c9cfdd', textAlign: 'center', fontSize: 16 },
  input: { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(232,184,109,0.35)', color: '#fff', borderRadius: 16, padding: 16 },
  link: { color: '#e8b86d', textAlign: 'center', padding: 8 },
});
