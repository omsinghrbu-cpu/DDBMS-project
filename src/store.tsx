import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ProjectState, Relation } from '@/types';
import { createDefaultProject, DEFAULT_RELATION, STORAGE_KEY } from '@/defaultData';

interface Store {
  state: ProjectState;
  setState: (updater: (prev: ProjectState) => ProjectState) => void;
  setRelation: (rel: Relation) => void;
  resetAll: () => void;
  loadExample: () => void;
  importState: (state: ProjectState) => void;
}

const Ctx = createContext<Store | null>(null);

function loadInitial(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProjectState;
      return { ...createDefaultProject(), ...parsed };
    }
  } catch {
    /* ignore */
  }
  return createDefaultProject();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setRaw] = useState<ProjectState>(loadInitial);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* ignore */
      }
    }, 250);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [state]);

  const store = useMemo<Store>(() => ({
    state,
    setState: (updater) => setRaw((prev) => updater(prev)),
    setRelation: (rel) =>
      setRaw((prev) => ({
        ...prev,
        relation: rel,
        fragmentationType: 'none',
        horizontalFragments: [],
        verticalFragments: [],
        hybridHorizontal: [],
        hybridVertical: [],
        allocations: [],
        replicas: [],
      })),
    resetAll: () => setRaw(createDefaultProject()),
    loadExample: () => setRaw((prev) => ({
      ...createDefaultProject(),
      sites: prev.sites,
      relation: structuredClone(DEFAULT_RELATION),
    })),
    importState: (s) => setRaw({ ...createDefaultProject(), ...s }),
  }), [state]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
