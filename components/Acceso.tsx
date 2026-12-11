"use client";

import { useState } from "react";
import { Mic } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function Acceso() {
  const [modo, setModo] = useState<"entrar" | "crear">("entrar");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "error" | "ok"; texto: string } | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setMensaje(null);
    const sb = supabase();
    try {
      if (modo === "entrar") {
        const { error } = await sb.auth.signInWithPassword({ email: correo.trim(), password: clave });
        if (error) throw error;
      } else {
        const { data, error } = await sb.auth.signUp({
          email: correo.trim(),
          password: clave,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) {
          setMensaje({ tipo: "ok", texto: "Te mandamos un correo para confirmar tu cuenta. Ábrelo y vuelve aquí." });
        }
      }
    } catch (err) {
      const t = err instanceof Error ? err.message : "Algo salió mal";
      const traducido =
        /invalid login/i.test(t) ? "Correo o contraseña incorrectos."
        : /email not confirmed/i.test(t) ? "Falta confirmar tu correo: revisa tu bandeja."
        : /already registered/i.test(t) ? "Ese correo ya tiene cuenta. Entra con tu contraseña."
        : /at least 6/i.test(t) ? "La contraseña necesita al menos 6 caracteres."
        : /rate limit/i.test(t) ? "Demasiados intentos. Espera un momento."
        : t;
      setMensaje({ tipo: "error", texto: traducido });
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[420px] flex-col justify-center px-6 py-10">
      <div className="mb-8 flex items-center gap-3">
        <div className="grid size-12 place-items-center rounded-2xl bg-acento text-sobre-acento">
          <Mic className="size-6" aria-hidden />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mis gastos</h1>
          <p className="text-sm text-tinta-3">Dilo, escríbelo o tómale foto al ticket.</p>
        </div>
      </div>

      <form onSubmit={enviar} className="space-y-3 rounded-3xl bg-superficie p-5 shadow-tarjeta">
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold text-tinta-2">Correo</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="w-full rounded-xl border border-linea bg-superficie-2 px-3.5 py-3 text-base outline-none focus:border-acento"
            placeholder="tu@correo.com"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold text-tinta-2">Contraseña</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            className="w-full rounded-xl border border-linea bg-superficie-2 px-3.5 py-3 text-base outline-none focus:border-acento"
            placeholder="Mínimo 6 caracteres"
          />
        </label>

        {mensaje && (
          <p className={`text-sm ${mensaje.tipo === "error" ? "text-peligro" : "text-acento"}`}>{mensaje.texto}</p>
        )}

        <button
          disabled={ocupado}
          className="w-full rounded-xl bg-acento py-3.5 text-base font-bold text-sobre-acento disabled:opacity-60"
        >
          {ocupado ? "Un momento…" : modo === "entrar" ? "Entrar" : "Crear mi cuenta"}
        </button>
      </form>

      <button
        onClick={() => { setModo(modo === "entrar" ? "crear" : "entrar"); setMensaje(null); }}
        className="mt-5 text-center text-sm font-semibold text-tinta-2"
      >
        {modo === "entrar" ? "¿Primera vez? Crea tu cuenta" : "Ya tengo cuenta, quiero entrar"}
      </button>
      <p className="mt-6 text-center text-xs text-tinta-3">Tus gastos son privados: solo tú los ves.</p>
    </div>
  );
}
