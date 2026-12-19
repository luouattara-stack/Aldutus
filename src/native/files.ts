import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { isNative, safely } from './platform';
import { today } from '../lib/util';

/** Exporte la sauvegarde : menu Partager sur Android, téléchargement ailleurs. */
export async function exportFile(json: string): Promise<boolean> {
  const name = `adultus-sauvegarde-${today()}.json`;
  if (isNative()) {
    const w = await safely('Fichiers', () => Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 }));
    if (!w) return false;
    await safely('Partage', () => Share.share({ title: 'Sauvegarde Adultus', url: w.uri, dialogTitle: 'Enregistrer ou envoyer la sauvegarde' }));
    return true;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
