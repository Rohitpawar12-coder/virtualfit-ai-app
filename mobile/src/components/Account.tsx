import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { Button, call } from '../screens/Studio';
import { useAuth } from '../store/auth';
import { s } from './ui';

export default function Account() {
  const { user, setUser, logout, remove } = useAuth();
  const [name, setName] = useState('');
  const fail = (e: Error) => Alert.alert('Could not finish', e.message);
  const rename = () => call('/api/auth/me', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
    .then(u => { setUser(u); setName(''); }).catch(fail);
  const confirm = (title: string, action: () => Promise<void>) =>
    Alert.alert(title, undefined, [{ text: 'Cancel' }, { text: 'Yes', style: 'destructive', onPress: () => { action().catch(fail); } }]);

  return (
    <View style={{ gap: 10 }}>
      <Text style={s.title}>{user?.name}</Text>
      <Text style={s.text}>{user?.email}</Text>
      <TextInput style={s.input} placeholder="New name" placeholderTextColor="#7d869c" value={name} onChangeText={setName} />
      <Button title="Change name" off={!name} onPress={rename} />
      <Button title="Log out" onPress={() => confirm('Log out?', logout)} />
      <Button title="Delete account" onPress={() => confirm('Delete account and its data?', remove)} />
    </View>
  );
}
