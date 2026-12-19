import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { safely } from './platform';

/**
 * Exporte la sauvegarde JSON sur Android : le fichier est écrit dans le cache
 * de l'application puis proposé via le menu Partager (Drive, Gmail, Fichiers…).
 */
export async function exportBackupNative(json: string): Promise<boolean> {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const path = `adultus-sauvegarde-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
  const written = await safely('Fichiers', () =>
    Filesystem.writeFile({ path, data: json, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true })
  );
  if (!written) return false;
  await safely('Partage', () =>
    Share.share({ title: 'Sauvegarde Adultus', text: 'Sauvegarde de mes données Adultus', url: written.uri, dialogTitle: 'Enregistrer ou envoyer la sauvegarde' })
  );
  return true;
}
