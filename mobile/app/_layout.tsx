import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as FS from 'expo-file-system/legacy';
import Splash from '../src/screens/Splash';
import Onboarding from '../src/screens/Onboarding';
import Login from '../src/screens/Login';
import { Button } from '../src/screens/Studio';
import { Store } from '../src/store';
import { Auth, useAuth } from '../src/store/auth';

const SEEN = FS.documentDirectory + 'seen';

function Gate() {
  const { user, offline, restore } = useAuth();
  if (user) return <Store><Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom', contentStyle: { backgroundColor: '#0b1020' } }} /></Store>;
  if (user === null) return <Login />;
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
      {offline ? <Button title="Retry" onPress={restore} /> : <ActivityIndicator color="#e8b86d" size="large" />}
      <Text style={{ color: '#c9cfdd', textAlign: 'center' }}>{offline ? 'Could not reach the server.' : 'Waking up the server. This can take a minute.'}</Text>
    </View>
  );
}

export default function Layout() {
  const [intro, setIntro] = useState<boolean>();
  useEffect(() => { FS.getInfoAsync(SEEN).then(i => setIntro(!i.exists)); }, []);
  return (
    <Splash>
      <SafeAreaProvider>
        <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: '#0b1020' }}>
          {intro === true && <Onboarding onDone={() => { FS.writeAsStringAsync(SEEN, '1'); setIntro(false); }} />}
          {intro === false && <Auth><Gate /></Auth>}
        </SafeAreaView>
      </SafeAreaProvider>
    </Splash>
  );
}
