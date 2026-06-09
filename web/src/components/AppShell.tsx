"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useEditMode } from "@/hooks/useEditMode";
import { useRol } from "@/hooks/useRol";
import { useAppData } from "@/hooks/useAppData";
import { ROLES } from "@/lib/roles";
import type { RolUsuario } from "@/lib/types";

const NAV = [
  { href: "/", label: "Tablero", icon: "◫" },
  { href: "/direccion", label: "Dirección", icon: "◉" },
  { href: "/seguimiento", label: "Seguimiento", icon: "▤" },
  { href: "/mi-bandeja", label: "Mi bandeja", icon: "◎" },
  { href: "/eventos", label: "Eventos", icon: "☰" },
  { href: "/nuevo", label: "Nuevo evento", icon: "＋" },
];

const MOBILE_NAV = [
  { href: "/", label: "Tablero", icon: "◫" },
  { href: "/eventos", label: "Eventos", icon: "☰" },
  { href: "/seguimiento", label: "Seguimiento", icon: "▤" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { editMode, setEditMode, unlock } = useEditMode();
  const { rol, setRol } = useRol();
  const { source, syncing } = useAppData();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [path]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-slate-50">
      {menuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] shrink-0 border-r border-slate-200 bg-white flex flex-col transition-transform duration-200 md:static md:z-auto md:w-64 md:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-arm-blue flex items-center justify-center text-white font-bold text-sm">
              ARM
            </div>
            <div>
              <p className="font-semibold text-arm-dark text-sm leading-tight">Eventos 2026</p>
              <p className="text-xs text-slate-500">Agencia Regional de Movilidad</p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                BD: {source === "supabase" ? "Supabase" : source === "sqlite" ? "SQLite" : "local"}
                {syncing ? " · guardando…" : ""}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV.map(({ href, label, icon }) => {
            const active = path === href || (href !== "/" && path.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-50 text-arm-blue"
                    : "text-slate-600 hover:bg-slate-50 hover:text-arm-dark"
                }`}
              >
                <span className="text-base w-5 text-center">{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <label className="block">
            <span className="text-xs text-slate-500 mb-1 block">Rol de sesión</span>
            <select
              value={rol}
              onChange={(e) => setRol(e.target.value as RolUsuario)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              {ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-1">{ROLES.find((r) => r.id === rol)?.descripcion}</p>
          </label>

          {editMode ? (
            <>
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Modo edición activo
              </div>
              <button
                onClick={() => setEditMode(false)}
                className="w-full text-sm py-2 px-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              >
                Cerrar edición
              </button>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                unlock(String(fd.get("pin") ?? ""));
              }}
              className="space-y-2"
            >
              <p className="text-xs text-slate-500">Solo lectura. PIN para editar.</p>
              <input
                name="pin"
                type="password"
                placeholder="PIN"
                className="w-full text-sm px-3 py-2 border border-slate-200 rounded-lg"
              />
              <button
                type="submit"
                className="w-full text-sm py-2 px-3 rounded-lg bg-arm-blue text-white font-medium hover:bg-blue-700"
              >
                Activar edición
              </button>
            </form>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
          >
            ☰
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-arm-dark">ARM Eventos 2026</p>
            <p className="truncate text-xs text-slate-500">
              BD: {source === "supabase" ? "Supabase" : source === "sqlite" ? "SQLite" : "local"}
            </p>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden overflow-y-auto pb-20 md:pb-0">{children}</main>

        <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          {MOBILE_NAV.map(({ href, label, icon }) => {
            const active = path === href || (href !== "/" && path.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] font-medium ${
                  active ? "text-arm-blue" : "text-slate-500"
                }`}
              >
                <span className="text-base leading-none">{icon}</span>
                <span className="truncate max-w-full">{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] font-medium text-slate-500"
          >
            <span className="text-base leading-none">⋯</span>
            <span>Más</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
