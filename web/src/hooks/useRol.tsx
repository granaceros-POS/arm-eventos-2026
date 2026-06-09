"use client";

import { useCallback, useEffect, useState } from "react";
import type { RolUsuario } from "@/lib/types";

const KEY = "arm-rol";

export function useRol() {
  const [rol, setRolState] = useState<RolUsuario>("coordinacion");

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY) as RolUsuario | null;
    if (saved) setRolState(saved);
  }, []);

  const setRol = useCallback((v: RolUsuario) => {
    setRolState(v);
    sessionStorage.setItem(KEY, v);
  }, []);

  return { rol, setRol };
}
