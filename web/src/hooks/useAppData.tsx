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
import { loadFromSupabase, supabaseConfigured } from "@/lib/supabase-store";

type DataSource = "supabase" | "sqlite" | "local";

type AppDataCtx = {
  data: AppData;
  persist: (next: AppData) => void;
  ready: boolean;
  source: DataSource;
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
  const [source, setSource] = useState<DataSource>("local");
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (supabaseConfigured()) {
        const fromCloud = await loadFromSupabase();
        if (cancelled) return;
        if (fromCloud) {
          setData(fromCloud);
          setSource("supabase");
          saveData(fromCloud);
          return;
        }
      }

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
    if (source === "supabase") {
      setSyncing(true);
      setTimeout(() => setSyncing(false), 400);
      return;
    }
    setSyncing(true);
    saveToApi(next).then((ok) => {
      if (ok) setSource("sqlite");
      setSyncing(false);
    });
  }, [source]);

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
