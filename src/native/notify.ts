import { LocalNotifications } from '@capacitor/local-notifications';
import type { ActionPerformed, LocalNotificationSchema, PendingResult, PermissionStatus } from '@capacitor/local-notifications';
import type { AppState, Reminder } from '../types';
import { parseDate, pad, today, weekday } from '../lib/util';
import { isNative, safely } from './platform';

/**
 * Notifications locales, sans serveur ni IA.
 * - Android : programmées dans le système (elles arrivent même application fermée,
 *   selon les autorisations et l'économie d'énergie du téléphone).
 * - Windows / navigateur : affichées tant que l'application est ouverte.
 */
const ACTION_TYPE = 'ADULTUS_REMINDER';
const SNOOZE_MIN = 10;
const idOf = (s: string): number => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (Math.abs(h) % 2_000_000_000) + 1;
};
const hm = (t: string): [number, number] => {
  const [h, m] = t.split(':').map(Number);
  return [h || 0, m || 0];
};
/** Capacitor : dimanche = 1 … samedi = 7 ; ADULTUS : lundi = 0 … dimanche = 6 */
const capWeekday = (d: number): number => ((d + 1) % 7) + 1;

export async function notificationsAllowed(ask: boolean): Promise<boolean> {
  if (isNative()) {
    const p: PermissionStatus | undefined = await safely('Notifications', () => LocalNotifications.checkPermissions());
    if (p?.display === 'granted') return true;
    if (!ask || p?.display === 'denied') return false;
    const r: PermissionStatus | undefined = await safely('Notifications', () => LocalNotifications.requestPermissions());
    return r?.display === 'granted';
  }
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (!ask || Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

function reminderNotifications(r: Reminder): LocalNotificationSchema[] {
  if (!r.enabled || !r.notify) return [];
  const [hour, minute] = hm(r.time);
  const base = { title: r.title, body: r.description || 'Rappel Adultus', actionTypeId: ACTION_TYPE, extra: { reminderId: r.id }, smallIcon: 'ic_stat_adultus', iconColor: '#046B50' };
  const out: LocalNotificationSchema[] = [];
  if (r.snoozedUntil && new Date(r.snoozedUntil).getTime() > Date.now())
    out.push({ ...base, id: idOf(r.id + 'snooze'), schedule: { at: new Date(r.snoozedUntil), allowWhileIdle: true } });
  if (r.repeat === 'aucune') {
    const at = parseDate(r.date);
    at.setHours(hour, minute, 0, 0);
    if (at.getTime() > Date.now()) out.push({ ...base, id: idOf(r.id), schedule: { at, allowWhileIdle: true } });
  } else if (r.repeat === 'quotidienne') {
    out.push({ ...base, id: idOf(r.id), schedule: { on: { hour, minute }, allowWhileIdle: true } });
  } else {
    for (const d of r.days) out.push({ ...base, id: idOf(r.id + 'd' + d), schedule: { on: { weekday: capWeekday(d), hour, minute }, allowWhileIdle: true } });
  }
  return out;
}

function waterNotifications(s: AppState): LocalNotificationSchema[] {
  const every = s.water.remindEvery;
  if (!every) return [];
  const [h0] = hm(s.water.remindFrom), [h1] = hm(s.water.remindTo);
  const out: LocalNotificationSchema[] = [];
  for (let h = h0; h <= h1; h += every)
    out.push({ id: idOf('water' + h), title: 'Hydratation', body: 'Un verre d’eau ? Ajoute-le dans Adultus.', smallIcon: 'ic_stat_adultus', iconColor: '#046B50', schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true } });
  return out;
}

let registered = false;
/** Reprogramme toutes les notifications d'après l'état courant. */
export async function scheduleAll(s: AppState): Promise<number> {
  if (!s.settings.notifications) {
    await cancelAll();
    return 0;
  }
  const list = [...s.reminders.flatMap(reminderNotifications), ...waterNotifications(s)];
  if (!isNative()) return list.length;
  if (!(await notificationsAllowed(false))) return 0;
  if (!registered) {
    registered = true;
    await safely('Notifications', () =>
      LocalNotifications.registerActionTypes({ types: [{ id: ACTION_TYPE, actions: [{ id: 'snooze', title: `Reporter ${SNOOZE_MIN} min` }, { id: 'ok', title: 'OK' }] }] })
    );
  }
  await cancelAll();
  if (list.length) await safely('Notifications', () => LocalNotifications.schedule({ notifications: list.slice(0, 64) }));
  return list.length;
}

async function cancelAll(): Promise<void> {
  if (!isNative()) return;
  const p: PendingResult | undefined = await safely('Notifications', () => LocalNotifications.getPending());
  if (p?.notifications.length) await safely('Notifications', () => LocalNotifications.cancel({ notifications: p.notifications.map((n) => ({ id: n.id })) }));
}

/** Gestion des actions : « Reporter 10 min » depuis la notification Android. */
export function listenActions(onSnooze: (reminderId: string, until: Date) => void, onOpen: () => void): void {
  if (!isNative()) return;
  void safely('Notifications', () =>
    LocalNotifications.addListener('localNotificationActionPerformed', (e: ActionPerformed) => {
      const id = (e.notification.extra as { reminderId?: string } | undefined)?.reminderId;
      if (e.actionId === 'snooze' && id) onSnooze(id, new Date(Date.now() + SNOOZE_MIN * 60_000));
      else onOpen();
    })
  );
}

/** Windows et navigateur : vérifie chaque minute les rappels dus pendant que l'application est ouverte. */
let lastMinute = '';
export function startInAppScheduler(get: () => AppState, onFire: (title: string, body: string) => void): () => void {
  if (isNative()) return () => undefined;
  const tick = () => {
    const now = new Date();
    const key = `${today()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    if (key === lastMinute) return;
    lastMinute = key;
    const s = get();
    if (!s.settings.notifications) return;
    const time = key.slice(11), d = today(), wd = weekday(d);
    for (const r of s.reminders) {
      if (!r.enabled || !r.notify) continue;
      const snoozeHit = r.snoozedUntil && r.snoozedUntil.slice(0, 16) === `${d}T${time}`;
      const due = r.time === time && (r.repeat === 'quotidienne' || (r.repeat === 'aucune' && r.date === d) || ((r.repeat === 'hebdomadaire' || r.repeat === 'personnalisée') && r.days.includes(wd)));
      if (due || snoozeHit) fire(r.title, r.description || 'Rappel Adultus', onFire);
    }
    const every = s.water.remindEvery;
    if (every && now.getMinutes() === 0) {
      const h = now.getHours(), [h0] = hm(s.water.remindFrom), [h1] = hm(s.water.remindTo);
      if (h >= h0 && h <= h1 && (h - h0) % every === 0) fire('Hydratation', 'Un verre d’eau ?', onFire);
    }
  };
  const t = setInterval(tick, 15_000);
  tick();
  return () => clearInterval(t);
}

function fire(title: string, body: string, onFire: (t: string, b: string) => void) {
  onFire(title, body);
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      /* certains navigateurs refusent hors service worker : le toast suffit */
    }
  }
}
