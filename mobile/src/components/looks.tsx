import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Button, call } from '../screens/Studio';
import { looksDir } from '../store/auth';

const STATUS: Record<string, string> = { starting: 'Starting', in_queue: 'Waiting in queue', processing: 'Creating your look' };

export function Processing({ status, error, onRetry, onBack }: { status: string; error?: string; onRetry: () => void; onBack: () => void }) {
  const move = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(move, { toValue: 1, duration: 1400, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, []);
  return (
    <View style={s.center}>
      <Text style={s.title}>{error ? 'Try-on did not finish' : STATUS[status] ?? 'Uploading photos'}</Text>
      {error ? (
        <>
          <Text style={s.text}>{error}</Text>
          <Button title="Retry" onPress={onRetry} />
          <Button title="Back to studio" onPress={onBack} />
        </>
      ) : (
        <View style={s.track}>
          <Animated.View style={[s.bar, { transform: [{ translateX: move.interpolate({ inputRange: [0, 1], outputRange: [-90, 260] }) }] }]} />
        </View>
      )}
    </View>
  );
}

export function Result({ before, after, onBack }: { before: string; after: string; onBack: () => void }) {
  const [saved, setSaved] = useState(false);
  const save = async () => {
    await FS.makeDirectoryAsync(looksDir(), { intermediates: true });
    await FS.copyAsync({ from: after, to: looksDir() + `${Date.now()}.png` });
    setSaved(true);
  };
  const backup = async () => {
    try {
      const data = await FS.readAsStringAsync(after, { encoding: 'base64' });
      const { url } = await call('/api/looks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: 'data:image/png;base64,' + data }) });
      Alert.alert('Backed up', 'The link works for 24 hours.\n' + url);
    } catch (e) {
      Alert.alert('Backup failed', (e as Error).message);
    }
  };
  return (
    <ScrollView style={s.fill} contentContainerStyle={s.body}>
      <Text style={s.title}>Your look</Text>
      <Image source={{ uri: after }} style={s.big} resizeMode="contain" />
      <Text style={s.text}>Original</Text>
      <Image source={{ uri: before }} style={s.big} resizeMode="contain" />
      <Button title={saved ? 'Saved' : 'Save look'} off={saved} onPress={save} />
      <Button title="Back up to cloud" onPress={backup} />
      <Button title="Share image" onPress={() => Sharing.shareAsync(after)} />
      <Button title="Try another outfit" onPress={onBack} />
    </ScrollView>
  );
}

export function SavedLooks() {
  const [looks, setLooks] = useState<string[]>([]);
  const [open, setOpen] = useState<string>();
  const load = useCallback(async () => {
    await FS.makeDirectoryAsync(looksDir(), { intermediates: true });
    setLooks((await FS.readDirectoryAsync(looksDir())).sort().reverse().map(f => looksDir() + f));
  }, []);
  useEffect(() => { load(); }, []);
  return (
    <View style={s.gap}>
      <Text style={s.title}>Saved looks</Text>
      {!looks.length && <Text style={s.text}>Save a try-on result and it will appear here.</Text>}
      {looks.map(uri => (
        <View key={uri} style={s.gap}>
          <Image source={{ uri }} style={open === uri ? s.big : s.small} resizeMode="contain" />
          <Button title={open === uri ? 'Close' : 'Open'} onPress={() => setOpen(open === uri ? undefined : uri)} />
          <Button title="Share" onPress={() => Sharing.shareAsync(uri)} />
          <Button title="Remove" onPress={() => FS.deleteAsync(uri).then(load)} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0b1020' },
  center: { flex: 1, backgroundColor: '#0b1020', justifyContent: 'center', padding: 24, gap: 16 },
  body: { padding: 20, gap: 12 },
  gap: { gap: 8 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  text: { color: '#c9cfdd' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: '#171c33' },
  bar: { width: 90, height: 8, borderRadius: 4, backgroundColor: '#e8b86d' },
  big: { width: '100%', aspectRatio: 2 / 3 },
  small: { width: '100%', height: 180 },
});
