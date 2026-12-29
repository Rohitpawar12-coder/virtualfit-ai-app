import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import * as FS from 'expo-file-system/legacy';
import { call, session } from '../screens/Studio';

export type G = { id: number; name: string; kind: string; gender: string; color: string; description: string };
export const fail = (e: Error) => Alert.alert('Could not finish', e.message);
export const json = (body: object) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function useValue() {
  const RECENT = FS.documentDirectory + `recent-${session.userId}`;
  const [list, setList] = useState<G[]>([]);
  const [hot, setHot] = useState<G[]>([]);
  const [favs, setFavs] = useState<number[]>([]);
  const [kinds, setKinds] = useState<string[]>([]);
  const [recent, setRecent] = useState<number[]>([]);
  const [item, setItem] = useState<any>();
  const [photo, setPhoto] = useState<string>();

  const load = () =>
    Promise.all([call('/api/garments'), call('/api/favorites'), call('/api/categories'), call('/api/trending')])
      .then(([g, f, k, h]) => { setList(g); setFavs(f); setKinds(k); setHot(h); })
      .catch(fail);
  useEffect(() => {
    load();
    FS.readAsStringAsync(RECENT).then(t => setRecent(JSON.parse(t))).catch(() => {});
  }, []);

  const view = (g: G) => {
    const next = [g.id, ...recent.filter(i => i !== g.id)].slice(0, 6);
    setRecent(next);
    FS.writeAsStringAsync(RECENT, JSON.stringify(next));
    router.push(`/garment/${g.id}`);
  };
  const toggle = (id: number) =>
    (favs.includes(id) ? call(`/api/favorites/${id}`, { method: 'DELETE' }) : call('/api/favorites', json({ garment_id: id }))).then(load).catch(fail);
  const tryOn = (g: G) =>
    call(`/api/garments/${g.id}`)
      .then(full => { setItem({ uri: full.image, data: full.image, kind: g.kind }); router.dismissTo('/studio'); })
      .catch(fail);

  return { list, hot, favs, kinds, recent, item, photo, setItem, setPhoto, load, view, toggle, tryOn };
}

const Ctx = createContext({} as ReturnType<typeof useValue>);
export const useStore = () => useContext(Ctx);
export function Store({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={useValue()}>{children}</Ctx.Provider>;
}
