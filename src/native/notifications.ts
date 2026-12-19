import { LocalNotifications } from '@capacitor/local-notifications';
import type { ActionPerformed, PendingResult, PermissionStatus } from '@capacitor/local-notifications';
import type { AdultusReminder } from '../types/engine';
import { isNative, safely } from './platform';

/** Les rappels ADULTUS utilisent les identifiants 70 000 à 79 999. */
const ID_BASE = 70000;
const ID_RANGE = 10000;
const HOUR = 9;

const hash = (s: string): number => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return ID_BASE + (Math.abs(h) % ID_RANGE);
};

export async function ensurePermission(): Promise<boolean> {
  if (!isNative()) return false;
  const current: PermissionStatus | undefined = await safely('Notifications', () => LocalNotifications.checkPermissions());
  if (current?.display === 'granted') return true;
  if (current?.display === 'denied') return false;
  const asked: PermissionStatus | undefined = await safely('Notifications', () => LocalNotifications.requestPermissions());
  return asked?.display === 'granted';
}

/**
 * Programme une notification Android à 9 h pour chaque rappel à venir
 * (échéances, factures, anniversaires, rendez-vous, tâches), et retire les anciennes.
 */
export async function scheduleReminders(list: AdultusReminder[]): Promise<number> {
  if (!isNative() || !(await ensurePermission())) return 0;
  const pending: PendingResult | undefined = await safely('Notifications', () => LocalNotifications.getPending());
  const old = (pending?.notifications ?? []).filter((n) => n.id >= ID_BASE && n.id < ID_BASE + ID_RANGE);
  if (old.length) await safely('Notifications', () => LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) }));

  const now = Date.now();
  const items = list
    .map((r) => {
      const [y, m, d] = r.date.split('-').map(Number);
      const at = new Date(y, m - 1, d, HOUR, 0, 0);
      return { r, at };
    })
    .filter(({ at }) => at.getTime() > now + 60_000)
    .slice(0, 60);

  if (!items.length) return 0;
  await safely('Notifications', () =>
    LocalNotifications.schedule({
      notifications: items.map(({ r, at }) => ({
        id: hash(r.date + r.t),
        title: 'Adultus',
        body: r.t,
        schedule: { at, allowWhileIdle: true },
        extra: { route: r.r },
        smallIcon: 'ic_stat_adultus',
        iconColor: '#046B50'
      }))
    })
  );
  return items.length;
}

/** Ouvre le bon module quand on touche une notification. */
export function listenNotificationTaps(): void {
  if (!isNative()) return;
  void safely('Notifications', () =>
    LocalNotifications.addListener('localNotificationActionPerformed', (event: ActionPerformed) => {
      const route = (event.notification.extra as { route?: string } | undefined)?.route;
      if (route) location.hash = route;
    })
  );
}
