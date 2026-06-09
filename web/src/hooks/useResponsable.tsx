"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "arm-responsable";

export function useResponsable() {
  const [responsable, setResponsableState] = useState("Todos");

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    if (saved) setResponsableState(saved);
  }, []);

  const setResponsable = useCallback((v: string) => {
    setResponsableState(v);
    sessionStorage.setItem(KEY, v);
  }, []);

  return { responsable, setResponsable };
}

export const RESPONSABLES_SUGERIDOS = [
  "Todos",
  "Laura Salazar",
  "Diana Albarracín",
  "Mailyn Castro",
  "Julieth Rojas",
  "Juan David Villamarín",
  "Felipe Restrepo",
  "Angie Rincón",
];
