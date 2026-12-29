import React, { createContext, useContext, useEffect, useState } from 'react';
import * as FS from 'expo-file-system/legacy';
import * as Store from 'expo-secure-store';
import { call, session } from '../screens/Studio';

export type User = { id: number; name: string; email: string };
export const looksDir = () => FS.documentDirectory + `looks/${session.userId}/`;

function useValue() {
  const [user, setUser] = useState<User | null>();
  const [offline, setOffline] = useState(false);

  const enter = async () => {
    const me: User = await call('/api/auth/me');
    session.userId = me.id;
    setUser(me);
  };
  const clear = async () => {
    session.token = '';
    session.userId = 0;
    await Store.deleteItemAsync('token');
    const files = await FS.readDirectoryAsync(FS.cacheDirectory!).catch(() => [] as string[]);
    await Promise.all(files.map(f => FS.deleteAsync(FS.cacheDirectory + f, { idempotent: true }).catch(() => {})));
    setUser(null);
  };
  const restore = async () => {
    setOffline(false);
    session.token = (await Store.getItemAsync('token')) ?? '';
    if (!session.token) return setUser(null);
    try { await enter(); }
    catch (e) {
      // only a rejected token signs you out; a sleeping server does not
      if ((e as Error).message === 'Please log in first') await clear();
      else setOffline(true);
    }
  };
  useEffect(() => { restore(); }, []);

  const signIn = async (token: string) => {
    session.token = token;
    await Store.setItemAsync('token', token);
    await enter();
  };
  const logout = async () => {
    await call('/api/auth/logout', { method: 'POST' }).catch(() => {});
    await clear();
  };
  const remove = async () => {
    await call('/api/auth/me', { method: 'DELETE' });
    await FS.deleteAsync(looksDir(), { idempotent: true });
    await clear();
  };
  return { user, offline, restore, signIn, logout, remove, setUser };
}

const Ctx = createContext({} as ReturnType<typeof useValue>);
export const useAuth = () => useContext(Ctx);
export function Auth({ children }: { children: React.ReactNode }) {
  return <Ctx.Provider value={useValue()}>{children}</Ctx.Provider>;
}
