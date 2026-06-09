"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { AppData } from "@/lib/types";
import { loadData, saveData, normalizeDataFromApi } from "@/lib/store";

type AppDataCtx = {
  data: AppData;
  persist: (next: AppData) => void;
  ready: boolean;
  source: "sqlite" | "local";
  syncing: boolean;
};

const Ctx = createContext<AppDataCtx | null>(null);

async function fetchFromApi(): Promise<AppData | null> {
  try {
    const res = await fetch("/api/data", { cache: "no-store" });
    if (!res.ok) return null;
    const json = await res.json();
    if (json.error) return null;
    return normalizeDataFromApi(json as AppData);
  } catch {
    return null;
  }
}

async function saveToApi(data: AppData): Promise<boolean> {
  try {
    const res = await fetch("/api/data", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [source, setSource] = useState<"sqlite" | "local">("local");
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const fromDb = await fetchFromApi();
      if (cancelled) return;
      if (fromDb) {
        setData(fromDb);
        setSource("sqlite");
        saveData(fromDb);
      } else {
        setData(loadData());
        setSource("local");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((next: AppData) => {
    saveData(next);
    setData(next);
    setSyncing(true);
    saveToApi(next).then((ok) => {
      if (ok) setSource("sqlite");
      setSyncing(false);
    });
  }, []);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        Cargando datos…
      </div>
    );
  }

  return (
    <Ctx.Provider value={{ data, persist, ready: true, source, syncing }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(Ctx);
  if (!ctx) {
    throw new Error("useAppData debe usarse dentro de AppDataProvider");
  }
  return ctx;
}
