import { useEffect } from 'react';
import { useStore } from '../store';
import { useBgImage } from '../lib/background';
import type { Background } from '../types';

/** Calcule l'apparence de l'image selon le mode choisi (plein écran, discret, flou, assombri). */
export function bgStyle(bg: Background) {
  const blur = bg.blur || bg.mode === 'blur' ? 18 : 0;
  const dim = bg.mode === 'dim';
  const brightness = (bg.brightness / 100) * (dim ? 0.65 : 1);
  const opacity = bg.mode === 'discreet' ? 0.38 : 1;
  const veil = Math.min(0.95, (bg.veil / 100) + (dim ? 0.25 : 0) + (bg.mode === 'discreet' ? 0.1 : 0));
  return {
    img: {
      objectPosition: `${bg.x}% ${bg.y}%`,
      transform: `scale(${bg.zoom / 100})${blur ? ' scale(1.06)' : ''}`,
      transformOrigin: `${bg.x}% ${bg.y}%`,
      filter: `brightness(${brightness})${blur ? ` blur(${blur}px)` : ''}`,
      opacity
    },
    veil: {
      background: bg.veilTint === 'theme'
        ? `linear-gradient(180deg, rgba(var(--accent-rgb), ${veil * 0.35}), rgba(var(--deep-rgb), ${veil}))`
        : `linear-gradient(180deg, rgba(0, 0, 0, ${veil * 0.75}), rgba(0, 0, 0, ${veil}))`
    }
  };
}

/** Arrière-plan de l'application : dégradé du thème, ou image personnelle avec voile. */
export default function Backdrop() {
  const bg = useStore((x) => x.settings.appearance.bg);
  const image = useBgImage();
  const st = bgStyle(bg);
  // Le flou de verre des cartes n'est activé qu'avec une image (économie de batterie).
  useEffect(() => { document.documentElement.dataset.bg = image ? 'image' : 'none'; }, [image]);
  return (
    <div className={`backdrop ${image ? 'has-image' : ''}`} aria-hidden="true">
      {image && <img src={image} alt="" style={st.img} />}
      {image && <div className="veil" style={st.veil} />}
    </div>
  );
}
