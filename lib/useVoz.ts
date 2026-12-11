"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Tipos mínimos de la Web Speech API (no vienen en lib.dom)
interface ResultadoVoz {
  isFinal: boolean;
  0: { transcript: string };
}
interface EventoVoz {
  resultIndex: number;
  results: ArrayLike<ResultadoVoz>;
}
interface Reconocedor {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: EventoVoz) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type ConstructorReconocedor = new () => Reconocedor;

function constructor(): ConstructorReconocedor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: ConstructorReconocedor;
    webkitSpeechRecognition?: ConstructorReconocedor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORES: Record<string, string> = {
  "not-allowed": "Permite el uso del micrófono para registrar con voz.",
  "service-not-allowed": "Tu navegador no deja usar el dictado aquí. Prueba con Chrome.",
  "no-speech": "No te escuché. Toca el micrófono y habla.",
  "audio-capture": "No encontré micrófono en este dispositivo.",
  network: "El dictado necesita internet.",
};

/** Dictado en español de México con el reconocimiento de voz del navegador (gratis). */
export function useVoz(alTerminar: (texto: string) => void) {
  const [soportado, setSoportado] = useState(true);
  const [escuchando, setEscuchando] = useState(false);
  const [parcial, setParcial] = useState("");
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Reconocedor | null>(null);
  const finalRef = useRef("");
  const callback = useRef(alTerminar);
  callback.current = alTerminar;

  useEffect(() => {
    setSoportado(constructor() !== null);
    return () => rec.current?.abort();
  }, []);

  const iniciar = useCallback(() => {
    const C = constructor();
    if (!C) {
      setSoportado(false);
      return;
    }
    setError(null);
    setParcial("");
    finalRef.current = "";
    const r = new C();
    r.lang = "es-MX";
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      let interino = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalRef.current += res[0].transcript + " ";
        else interino += res[0].transcript;
      }
      setParcial((finalRef.current + interino).trim());
    };
    r.onerror = (e) => {
      if (e.error !== "aborted") setError(ERRORES[e.error] ?? "No pude escucharte. Intenta otra vez.");
    };
    r.onend = () => {
      setEscuchando(false);
      const texto = finalRef.current.trim();
      if (texto) callback.current(texto);
    };
    rec.current = r;
    try {
      r.start();
      setEscuchando(true);
    } catch {
      setError("No pude iniciar el micrófono.");
    }
  }, []);

  const detener = useCallback(() => rec.current?.stop(), []);

  return { soportado, escuchando, parcial, error, iniciar, detener };
}
