"use client";

import { useEffect, useId, useRef, useState } from "react";

/** Lecteur YouTube chargé seulement au clic (aucun cookie avant action de l'utilisateur). */
export function VideoFacade({ youtubeId, title, label, notice, poster }: { youtubeId: string; title: string; label: string; notice: string; poster: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const noticeId = useId();

  // Le bouton disparaît au clic : le focus passe au lecteur pour ne pas retomber en haut de page.
  useEffect(() => {
    if (on) frame.current?.focus();
  }, [on]);

  if (on) {
    return (
      <iframe
        ref={frame}
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }
  return (
    <button type="button" onClick={() => setOn(true)} className="group absolute inset-0 text-left" aria-label={`${label} : ${title}`} aria-describedby={noticeId}>
      {/* Affiche décorative : le bouton porte déjà le titre de la vidéo */}
      <span aria-hidden="true">{poster}</span>
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-encre/35 p-6 text-center text-blanc transition-colors group-hover:bg-encre/20">
        <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-blanc text-encre transition-transform duration-500 group-hover:scale-105">
          <svg viewBox="0 0 24 24" className="ml-1 h-6 w-6" aria-hidden>
            <path d="M8 5v14l11-7z" fill="currentColor" />
          </svg>
        </span>
        {/* Cartouche opaque : contraste suffisant quelle que soit l'affiche */}
        <span className="flex max-w-xs flex-col items-center gap-1.5 bg-encre/85 px-4 py-3">
          <span className="text-sm font-semibold">{label}</span>
          <span id={noticeId} className="text-xs leading-snug text-blanc/90">
            {notice}
          </span>
        </span>
      </span>
    </button>
  );
}
