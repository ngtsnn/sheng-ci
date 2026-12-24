import * as React from "react";
import type { DictionaryRepository } from "@sheng-ci/dictionary-core";
import {
  LocalFixtureDictionaryRepository,
  type DevNetworkSimulation,
} from "./fixture-repository";
import { SupabaseDictionaryRepository } from "./supabase-repository";

export interface RepositoryContextValue {
  repository: DictionaryRepository;
  mode: "supabase" | "fixture";
  simulation: DevNetworkSimulation;
  setSimulation: (next: DevNetworkSimulation) => void;
  debounceMs: number;
}

const RepositoryContext = React.createContext<RepositoryContextValue | null>(
  null,
);

function parseDebounce(): number {
  const rawStr = import.meta.env.VITE_SEARCH_DEBOUNCE_MS as string | undefined;
  if (!rawStr || rawStr.trim() === "") return 300;
  const raw = Number(rawStr);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 2000) return raw;
  return 300;
}

function createDefaultRepository(): DictionaryRepository {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (url && anonKey) {
    return new SupabaseDictionaryRepository({ url, anonKey });
  }
  return new LocalFixtureDictionaryRepository();
}

export function RepositoryProvider({
  children,
  repository: injected,
}: {
  children: React.ReactNode;
  repository?: DictionaryRepository;
}) {
  const repoRef = React.useRef<DictionaryRepository | null>(null);
  if (!repoRef.current) {
    repoRef.current = injected ?? createDefaultRepository();
  }
  const repository = injected ?? repoRef.current;

  const [simulation, setSimulationState] =
    React.useState<DevNetworkSimulation>("normal");

  const setSimulation = React.useCallback(
    (next: DevNetworkSimulation) => {
      setSimulationState(next);
      if (repository instanceof LocalFixtureDictionaryRepository) {
        repository.setSimulation(next);
      }
    },
    [repository],
  );

  const value = React.useMemo<RepositoryContextValue>(
    () => ({
      repository,
      mode: repository.mode,
      simulation,
      setSimulation,
      debounceMs: parseDebounce(),
    }),
    [repository, simulation, setSimulation],
  );

  return (
    <RepositoryContext.Provider value={value}>
      {children}
    </RepositoryContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDictionaryRepository(): RepositoryContextValue {
  const ctx = React.useContext(RepositoryContext);
  if (!ctx) {
    throw new Error(
      "useDictionaryRepository must be used within RepositoryProvider",
    );
  }
  return ctx;
}
