"use client";

import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { loadData } from "@/lib/store";

type EditCtx = {
  editMode: boolean;
  setEditMode: (v: boolean) => void;
  unlock: (pin: string) => boolean;
};

const Ctx = createContext<EditCtx>({
  editMode: false,
  setEditMode: () => {},
  unlock: () => false,
});

export function EditModeProvider({ children }: { children: React.ReactNode }) {
  const [editMode, setEditMode] = useState(false);

  const unlock = useCallback((pin: string) => {
    const data = loadData();
    if (pin === data.parametros.edit_pin) {
      setEditMode(true);
      return true;
    }
    alert("PIN incorrecto");
    return false;
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem("arm-edit");
    if (saved === "1") setEditMode(true);
  }, []);

  useEffect(() => {
    sessionStorage.setItem("arm-edit", editMode ? "1" : "0");
  }, [editMode]);

  return (
    <Ctx.Provider value={{ editMode, setEditMode, unlock }}>{children}</Ctx.Provider>
  );
}

export function useEditMode() {
  return useContext(Ctx);
}
