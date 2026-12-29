import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as FS from 'expo-file-system/legacy';
import { Processing, Result } from '../components/looks';

export const API = process.env.EXPO_PUBLIC_API_URL;
const CATS = ['tops', 'bottoms', 'one-pieces'] as const;
type Pic = { uri: string; data: string };

export const session = { token: '', userId: 0 };

export async function call(path: string, init?: RequestInit) {
  const headers = { ...(init?.headers as Record<string, string>), Authorization: `Bearer ${session.token}` };
  const r = await fetch(API + path, { ...init, headers });
  const body = r.status === 204 ? null : await r.json();
  if (!r.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'Check what you entered and try again.');
  return body;
}

export async function pick(camera: boolean, done: (p: Pic) => void) {
  if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    return Alert.alert('Camera is off', 'Allow camera access in your phone settings.');
  }
  const open = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const res = await open({ mediaTypes: ['images'], quality: 0.6, base64: true });
  const a = res.assets?.[0];
  if (a?.base64) done({ uri: a.uri, data: `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` });
}

export function Button({ title, onPress, off }: { title: string; onPress: () => void; off?: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable accessibilityRole="button" disabled={off} onPress={onPress} style={off && s.off}
        onPressIn={() => Animated.spring(scale, { toValue: 0.94, useNativeDriver: true }).start()}
        onPressOut={() => Animated.spring(scale, { toValue: 1, friction: 3, useNativeDriver: true }).start()}>
        <LinearGradient colors={['#e8b86d', '#d97757']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btn}>
          <Text style={[s.btnText, { color: '#0b1020' }]}>{title}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

function Slot({ label, pic, set }: { label: string; pic?: Pic; set: (p: Pic) => void }) {
  return (
    <View style={s.slot}>
      <Text style={s.label}>{label}</Text>
      {pic ? <Image source={{ uri: pic.uri }} style={s.thumb} /> : <View style={s.thumb} />}
      <Button title="Camera" onPress={() => pick(true, set)} />
      <Button title="Gallery" onPress={() => pick(false, set)} />
    </View>
  );
}

export default function Studio({ item, photo }: { item?: Pic & { kind: string }; photo?: string }) {
  const [person, setPerson] = useState<Pic | undefined>(photo ? { uri: photo, data: photo } : undefined);
  const [garment, setGarment] = useState<Pic | undefined>(item);
  const [cat, setCat] = useState<(typeof CATS)[number]>(item?.kind === 'Jeans' ? 'bottoms' : item?.kind === 'Dresses' ? 'one-pieces' : 'tops');
  const [result, setResult] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string>();
  const [demo, setDemo] = useState(false);
  useEffect(() => { call('/health').then(h => setDemo(!h.configured)).catch(() => {}); }, []);


  async function generate() {
    setBusy(true);
    setResult(undefined);
    setError(undefined);
    setStatus('');
    try {
      const { id } = await call('/api/tryon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ person: person!.data, garment: garment!.data, category: cat }),
      });
      for (let i = 0; i < 60; i++) {
        await new Promise(done => setTimeout(done, 2000));
        const job = await call(`/api/tryon/${id}`);
        setStatus(job.status);
        if (job.status === 'completed') {
          const file = FS.cacheDirectory + `${id}.png`;
          await FS.downloadAsync(job.image, file);
          return setResult(file);
        }
        if (job.status === 'failed') throw new Error(job.error?.message ?? 'Try-on failed.');
      }
      throw new Error('This is taking too long. Try again.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (busy || error) return <Processing status={status} error={error} onRetry={generate} onBack={() => setError(undefined)} />;
  if (result && person) return <Result before={person.uri} after={result} onBack={() => setResult(undefined)} />;

  return (
    <View style={s.screen}>
        <ScrollView contentContainerStyle={s.body}>
          <Text style={s.title}>VirtualFit AI</Text>
          <Text style={s.label}>Your photo is sent for processing only when you tap Try it on.</Text>
          {demo && <Text style={s.label}>Demo mode: no AI model is set up on the server, so AI try-on is off. Live preview still works.</Text>}
          <View style={s.row}>
            <Slot label="You" pic={person} set={setPerson} />
            <Slot label="Garment" pic={garment} set={setGarment} />
          </View>
          <View style={s.row}>
            {CATS.map(c => (
              <Pressable key={c} onPress={() => setCat(c)} style={[s.chip, c === cat && s.chipOn]}>
                <Text style={s.btnText}>{c === 'one-pieces' ? 'dresses' : c}</Text>
              </Pressable>
            ))}
          </View>
          <Button title="Try it on" onPress={generate} off={!person || !garment || busy || demo} />
        </ScrollView>
      </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0b1020' },
  body: { padding: 20, gap: 14 },
  gap: { gap: 8 },
  row: { flexDirection: 'row', gap: 10 },
  slot: { flex: 1, gap: 8 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  label: { color: '#c9cfdd' },
  thumb: { width: '100%', aspectRatio: 3 / 4, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  compare: { flex: 1, aspectRatio: 2 / 3, borderRadius: 12 },
  look: { width: '100%', aspectRatio: 2 / 3, borderRadius: 16 },
  btn: { padding: 14, borderRadius: 12, alignItems: 'center' },
  off: { opacity: 0.4 },
  btnText: { color: '#fff', fontWeight: '600' },
  chip: { flex: 1, padding: 10, borderRadius: 20, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  chipOn: { backgroundColor: '#b98a45' },
});
