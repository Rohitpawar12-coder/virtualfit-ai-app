import { router } from 'expo-router';
import Live from '../../src/screens/Live';
import { Focused } from '../../src/components/ui';
import { useStore } from '../../src/store';
export default function Screen() {
  const { list, setPhoto, setItem } = useStore();
  return <Focused><Live list={list} onCapture={(data, g) => { setPhoto(data); setItem(g); router.navigate('/studio'); }} /></Focused>;
}
