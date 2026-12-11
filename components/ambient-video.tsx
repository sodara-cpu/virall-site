"use client";

import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/paths";

/** Vidéo d'ambiance muette, lue seulement quand elle est visible et si le visiteur accepte les animations. */
export function AmbientVideo({ src, poster, label, className = "", pauseLabel, playLabel }: { src: string; poster: string; label: string; className?: string; pauseLabel: string; playLabel: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const userStarted = useRef(false);
  const [near, setNear] = useState(false);
  // Préférences lues une seule fois : animations réduites, économie de données
  const prefs = useRef<{ reduce: boolean; saveData: boolean } | null>(null);
  const getPrefs = () => {
    if (!prefs.current) {
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      prefs.current = {
        reduce: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        saveData: !!conn?.saveData,
      };
    }
    return prefs.current;
  };

  // Charge l'affiche seulement à l'approche de la vidéo
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const { reduce, saveData } = getPrefs();
    // Pas de lecture automatique si le visiteur réduit les animations ou économise ses données : il lance la vidéo lui-même.
    if ((reduce || saveData) && !userStarted.current) {
      setUserPaused(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !userPaused) v.play().then(() => setPaused(false)).catch(() => setPaused(true));
      else {
        v.pause();
        setPaused(true);
      }
    }, { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [userPaused]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      userStarted.current = true;
      setUserPaused(false);
      v.play().then(() => setPaused(false)).catch(() => {});
    } else {
      setUserPaused(true);
      v.pause();
      setPaused(true);
    }
  };

  return (
    <div className={`relative ${className}`}>
      <video ref={ref} className="absolute inset-0 h-full w-full object-cover" src={asset(src)} poster={near ? asset(poster) : undefined} muted loop playsInline preload="none" aria-label={label} />
      <button
        type="button"
        onClick={toggle}
        className="absolute bottom-0 left-0 z-10 min-h-11 bg-encre/75 px-3 py-1.5 text-xs font-semibold text-blanc hover:bg-encre"
      >
        <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span> {paused ? playLabel : pauseLabel}
      </button>
    </div>
  );
}
