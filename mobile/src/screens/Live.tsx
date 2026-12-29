import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as ImagePicker from 'expo-image-picker';
import { Button, call } from './Studio';
import { page } from '../utils/overlay';

type G = { id: number; name: string; kind: string };

export default function Live({ list, onCapture }: { list: G[]; onCapture: (data: string, item: any) => void }) {
  const [allowed, setAllowed] = useState(false);
  const [front, setFront] = useState(true);
  const [dots, setDots] = useState(false);
  const [item, setItem] = useState<any>();

  const ask = () => ImagePicker.requestCameraPermissionsAsync().then(p => setAllowed(p.granted));
  useEffect(() => { ask(); }, []);

  const choose = (g: G) =>
    call(`/api/garments/${g.id}`)
      .then(f => setItem({ uri: f.image, data: f.image, kind: g.kind }))
      .catch(e => Alert.alert('Could not load garment', e.message));

  if (!allowed) return <View style={s.fill}><Button title="Allow camera" onPress={ask} /></View>;

  return (
    <View style={s.fill}>
      <WebView
        key={`${front}${dots}${item?.data.length}`}
        style={s.fill}
        originWhitelist={['*']}
        source={{ html: page(item?.data, item?.kind, front, dots), baseUrl: 'https://localhost' }}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grant"
        onMessage={e => {
          const m = e.nativeEvent.data;
          if (m.startsWith('data:image/')) onCapture(m, item);
          else Alert.alert('Live preview stopped', m);
        }}
      />
      <ScrollView horizontal style={s.strip}>
        {list.map(g => (
          <Pressable key={g.id} style={s.chip} onPress={() => choose(g)}><Text style={s.text}>{g.name}</Text></Pressable>
        ))}
      </ScrollView>
      <Button title="Switch camera" onPress={() => setFront(!front)} />
      <Button title={dots ? 'Hide body points' : 'Show body points'} onPress={() => setDots(!dots)} />
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  strip: { flexGrow: 0, padding: 8 },
  chip: { padding: 10, marginRight: 8, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  text: { color: '#fff' },
});
