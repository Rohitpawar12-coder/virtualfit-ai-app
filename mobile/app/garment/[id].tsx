import { Image, ScrollView, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, call } from '../../src/screens/Studio';
import { fail, useStore } from '../../src/store';
import { s, src } from '../../src/components/ui';

export default function Details() {
  const { id } = useLocalSearchParams();
  const { list, favs, toggle, tryOn, load } = useStore();
  const g = list.find(x => x.id === Number(id));
  if (!g) return <Button title="Back" onPress={() => router.back()} />;
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.body}>
      <Button title="Back" onPress={() => router.back()} />
      <Image source={src(g)} style={s.big} resizeMode="contain" />
      <Text style={s.title}>{g.name}</Text>
      <Text style={s.text}>{[g.kind, g.gender, g.color].filter(Boolean).join(', ')}</Text>
      <Text style={s.text}>{g.description}</Text>
      <Button title="Try this outfit" onPress={() => tryOn(g)} />
      <Button title={favs.includes(g.id) ? 'Remove favorite' : 'Add favorite'} onPress={() => toggle(g.id)} />
      <Button title="Delete garment" onPress={() => call(`/api/garments/${g.id}`, { method: 'DELETE' }).then(() => { router.back(); load(); }).catch(fail)} />
    </ScrollView>
  );
}
