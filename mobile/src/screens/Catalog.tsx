import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useStore, G } from '../store';
import { Card, Chips, s } from '../components/ui';
import { SavedLooks } from '../components/looks';
import { Button } from './Studio';

export default function Catalog({ favorites }: { favorites?: boolean }) {
  const { list, hot, favs, kinds, recent, view, load, setItem } = useStore();
  const [kind, setKind] = useState('All');
  const [gender, setGender] = useState('All');
  const shown = list.filter(g =>
    (!favorites || favs.includes(g.id)) && (kind === 'All' || g.kind === kind) && (gender === 'All' || g.gender === gender));
  const row = (title: string, items: G[]) => !favorites && items.length > 0 && (
    <View style={{ gap: 8 }}>
      <Text style={s.title}>{title}</Text>
      <ScrollView horizontal contentContainerStyle={{ gap: 10 }}>
        {items.map(g => <Card key={g.id} g={g} width={120} onPress={() => view(g)} />)}
      </ScrollView>
    </View>
  );
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.body}>
      <Text style={s.title}>{favorites ? 'Favorites' : 'Find your next look'}</Text>
      {!favorites && <Button title="Start virtual try-on" onPress={() => { setItem(undefined); router.navigate('/studio'); }} />}
      {row('New arrivals', list.slice(0, 6))}
      {row('Trending', hot)}
      {row('Recently viewed', recent.flatMap(id => list.filter(g => g.id === id)))}
      <Chips list={['All', 'Men', 'Women', 'Unisex']} value={gender} set={setGender} />
      <Chips list={['All', ...kinds]} value={kind} set={setKind} />
      {!shown.length && <Text style={s.text}>Nothing here yet.</Text>}
      <View style={s.wrap}>{shown.map(g => <Card key={g.id} g={g} width="48%" onPress={() => view(g)} />)}</View>
      {favorites && <SavedLooks />}
      <Button title="Refresh" onPress={load} />
    </ScrollView>
  );
}
