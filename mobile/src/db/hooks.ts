import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import type { LogStore } from './LogStore';

export const StoreContext = createContext<LogStore | null>(null);

export function useStore(): LogStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore needs a signed-in user.');
  return store;
}

/** Reads from the phone's database, and again after every change to it. */
export function useLogs<T>(read: (store: LogStore) => T): T {
  const store = useStore();
  const version = useSyncExternalStore(store.subscribe, store.getVersion);
  // The version stands for the whole content, and queries here take well under a millisecond.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => read(store), [store, version, read]);
}
