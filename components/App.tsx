"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ChartColumn, ListOrdered, LogOut, MapPin, Mic } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { cargarTodo, type Datos } from "@/lib/datos";
import { dinero, hoyISO, mesDe } from "@/lib/fechas";
import type { Borrador } from "@/lib/tipos";
import Acceso from "./Acceso";
import Registrar from "./Registrar";
import Movimientos from "./Movimientos";
import Resumen from "./Resumen";
import Lugares from "./Lugares";
import Confirmar from "./Confirmar";

type Pestana = "registrar" | "movimientos" | "resumen" | "lugares";

const PESTANAS: { id: Pestana; nombre: string; Icono: typeof Mic }[] = [
  { id: "registrar", nombre: "Registrar", Icono: Mic },
  { id: "movimientos", nombre: "Movimientos", Icono: ListOrdered },
  { id: "resumen", nombre: "Resumen", Icono: ChartColumn },
  { id: "lugares", nombre: "Lugares", Icono: MapPin },
];

const VACIO: Datos = { categorias: [], lugares: [], gastos: [], reglas: [] };

export default function App() {
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined);
  const [datos, setDatos] = useState<Datos>(VACIO);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pestana, setPestana] = useState<Pestana>("registrar");
  const [borradores, setBorradores] = useState<Borrador[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await cargarTodo());
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar tus datos");
    } finally {
      setCargando(false);
    }
  }, []);

  const uid = sesion?.user.id;
  useEffect(() => {
    if (uid) recargar();
    else setDatos(VACIO);
  }, [uid, recargar]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2600);
    return () => clearTimeout(t);
  }, [aviso]);

  const totalMes = useMemo(() => {
    const mes = mesDe(hoyISO());
    return datos.gastos.filter((g) => g.fecha.startsWith(mes)).reduce((s, g) => s + g.monto, 0);
  }, [datos.gastos]);

  if (sesion === undefined) {
    return <div className="grid min-h-dvh place-items-center text-tinta-3">Cargando…</div>;
  }
  if (!sesion) return <Acceso />;

  return (
    <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-fondo/90 px-5 pb-3 pt-[max(env(safe-area-inset-top),14px)] backdrop-blur">
        <div>
          <p className="text-[13px] font-medium text-tinta-3">Este mes</p>
          <p className="cifra text-[22px] font-bold leading-tight">{dinero(totalMes)}</p>
        </div>
        <button
          onClick={() => supabase().auth.signOut()}
          className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-tinta-3 hover:bg-superficie"
          title={sesion.user.email ?? "Salir"}
        >
          <LogOut className="size-4" aria-hidden />
          Salir
        </button>
      </header>

      <main className="flex-1 px-4 pb-28">
        {error && (
          <div className="mb-3 rounded-2xl border border-peligro/30 bg-superficie p-3 text-sm text-peligro">
            {error}{" "}
            <button className="font-semibold underline" onClick={recargar}>Reintentar</button>
          </div>
        )}
        {pestana === "registrar" && (
          <Registrar datos={datos} cargando={cargando} alInterpretar={setBorradores} alEditar={setBorradores} />
        )}
        {pestana === "movimientos" && <Movimientos datos={datos} alEditar={setBorradores} />}
        {pestana === "resumen" && <Resumen datos={datos} />}
        {pestana === "lugares" && <Lugares datos={datos} alCambiar={recargar} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto grid max-w-[520px] grid-cols-4">
          {PESTANAS.map(({ id, nombre, Icono }) => {
            const activa = pestana === id;
            return (
              <button
                key={id}
                onClick={() => setPestana(id)}
                aria-current={activa ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11.5px] font-semibold transition-colors ${
                  activa ? "text-acento" : "text-tinta-3"
                }`}
              >
                <Icono className="size-[22px]" strokeWidth={activa ? 2.3 : 1.9} aria-hidden />
                {nombre}
              </button>
            );
          })}
        </div>
      </nav>

      {borradores && (
        <Confirmar
          inicial={borradores}
          datos={datos}
          alCerrar={() => setBorradores(null)}
          alGuardar={async (mensaje) => {
            setBorradores(null);
            setAviso(mensaje);
            await recargar();
          }}
        />
      )}

      {aviso && (
        <div className="subir fixed inset-x-0 bottom-24 z-50 mx-auto w-fit rounded-full bg-tinta px-4 py-2.5 text-sm font-semibold text-fondo shadow-tarjeta">
          {aviso}
        </div>
      )}
    </div>
  );
}
