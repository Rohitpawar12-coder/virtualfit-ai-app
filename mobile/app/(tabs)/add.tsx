import { useState } from 'react';
import { Image, ScrollView, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Button, call, pick } from '../../src/screens/Studio';
import { fail, json, useStore } from '../../src/store';
import { Chips, s } from '../../src/components/ui';

const EMPTY = { name: '', color: '', description: '', kind: 'T-shirts', gender: 'Unisex', image: '' };

export default function Add() {
  const { kinds, load } = useStore();
  const [form, setForm] = useState(EMPTY);
  const add = () => call('/api/garments', json(form)).then(() => { setForm(EMPTY); load(); router.navigate('/'); }).catch(fail);
  return (
    <ScrollView style={s.screen} contentContainerStyle={s.body}>
      {form.image ? <Image source={{ uri: form.image }} style={s.big} resizeMode="contain" /> : null}
      <Button title="Choose garment photo" onPress={() => pick(false, p => setForm(f => ({ ...f, image: p.data })))} />
      {(['name', 'color', 'description'] as const).map(k => (
        <TextInput key={k} style={s.input} placeholder={k} placeholderTextColor="#888" value={form[k]} onChangeText={v => setForm({ ...form, [k]: v })} />
      ))}
      <Chips list={kinds} value={form.kind} set={v => setForm({ ...form, kind: v })} />
      <Chips list={['Men', 'Women', 'Unisex']} value={form.gender} set={v => setForm({ ...form, gender: v })} />
      <Button title="Save to catalog" onPress={add} off={!form.name || !form.image} />
    </ScrollView>
  );
}
