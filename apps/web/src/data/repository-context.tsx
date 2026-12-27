import * as React from "react";
import type { DictionaryRepository } from "@sheng-ci/dictionary-core";
import { LocalFixtureDictionaryRepository } from "./fixture-repository";
import { SupabaseDictionaryRepository } from "./supabase-repository";

export interface RepositoryContextValue {
  repository: DictionaryRepository;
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

  const value = React.useMemo<RepositoryContextValue>(
    () => ({
      repository,
      debounceMs: parseDebounce(),
    }),
    [repository],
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
