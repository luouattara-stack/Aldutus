/**
 * Image d'arrière-plan personnelle. Stockée à part des autres données
 * (clé « adultus3-bg ») pour que l'application reste rapide.
 */
import { useSyncExternalStore } from 'react';
import { Preferences } from '@capacitor/preferences';
import { isNative, safely } from '../native/platform';

export const BG_KEY = 'adultus3-bg';
let image: string | null = null;
try { image = localStorage.getItem(BG_KEY); } catch { image = null; }
const listeners = new Set<() => void>();

export const getBgImage = (): string | null => image;
export function setBgImage(v: string | null): boolean {
  try {
    if (v) localStorage.setItem(BG_KEY, v); else localStorage.removeItem(BG_KEY);
  } catch {
    return false;
  }
  image = v;
  if (isNative()) void safely('Fond d’écran', () => (v ? Preferences.set({ key: BG_KEY, value: v }) : Preferences.remove({ key: BG_KEY })));
  listeners.forEach((l) => l());
  return true;
}
export function useBgImage(): string | null {
  return useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => image);
}

/** Compresse l'image choisie (galerie Android ou fichiers Windows) : 1600 px max, JPEG. */
export function compressBackground(file: File, max = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.78));
    };
    img.src = url;
  });
}
