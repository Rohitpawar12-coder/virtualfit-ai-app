import { Alert, Linking, ScrollView, Text } from 'react-native';
import * as FS from 'expo-file-system/legacy';
import Account from '../../src/components/Account';
import { SavedLooks } from '../../src/components/looks';
import { Focused, s } from '../../src/components/ui';
import { Button } from '../../src/screens/Studio';

export default function Profile() {
  const clear = async () => {
    const files = await FS.readDirectoryAsync(FS.cacheDirectory!);
    await Promise.all(files.map(f => FS.deleteAsync(FS.cacheDirectory + f, { idempotent: true })));
    Alert.alert('Cache cleared');
  };
  return (
    <Focused>
      <ScrollView contentContainerStyle={s.body}>
        <Account />
        <SavedLooks />
        <Button title="Camera and photo permissions" onPress={() => Linking.openSettings()} />
        <Button title="Clear cached images" onPress={clear} />
        <Text style={s.text}>Privacy: try-on photos are sent for processing only when you tap Try it on. Saved looks stay on this phone unless you back them up.</Text>
        <Text style={s.text}>VirtualFit AI 1.0.0</Text>
      </ScrollView>
    </Focused>
  );
}
