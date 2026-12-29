import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const TABS = [
  ['index', 'Home', 'home'], ['live', 'Live', 'videocam'], ['studio', 'Studio', 'shirt'],
  ['add', 'Add', 'add-circle'], ['favorites', 'Favorites', 'heart'], ['profile', 'Profile', 'person'],
] as const;

export default function Layout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: '#0b1020' }, tabBarActiveTintColor: '#e8b86d', tabBarInactiveTintColor: '#7d869c', tabBarStyle: { backgroundColor: '#0f1528', borderTopColor: '#232a45' } }}>
      {TABS.map(([name, title, icon]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Ionicons name={icon} size={size} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}
