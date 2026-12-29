import Studio from '../../src/screens/Studio';
import { useStore } from '../../src/store';
export default function Screen() {
  const { item, photo } = useStore();
  return <Studio key={`${item?.data.length}-${photo?.length}`} item={item} photo={photo} />;
}
