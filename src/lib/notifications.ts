import { Order, OrderStatus } from './enums';
import { getToday, getTomorrow } from './date-utils';

const NOTIFIED_KEY = 'longge_notified_ids';
const FEEDBACK_SETTINGS_KEY = 'longge_feedback_settings';
const MORNING_ALARM_LAST_FIRED_KEY = 'longge_morning_alarm_last_fired';

export interface UserFeedbackSettings {
  vibration: boolean;
  sound: boolean;
  browserNotify: boolean;
  morningAlarmEnabled: boolean;
  morningAlarmTime: string;
}

const DEFAULT_FEEDBACK_SETTINGS: UserFeedbackSettings = {
  vibration: true,
  sound: true,
  browserNotify: true,
  morningAlarmEnabled: false,
  morningAlarmTime: '09:00',
};

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined') return 'default';
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

function getNotifiedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIFIED_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function saveNotifiedIds(ids: Set<string>): void {
  try {
    localStorage.setItem(NOTIFIED_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore
  }
}

export function getUserFeedbackSettings(): UserFeedbackSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_FEEDBACK_SETTINGS };
  try {
    const raw = localStorage.getItem(FEEDBACK_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_FEEDBACK_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserFeedbackSettings>;
    return { ...DEFAULT_FEEDBACK_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_FEEDBACK_SETTINGS };
  }
}

export function setUserFeedbackSettings(settings: Partial<UserFeedbackSettings>): UserFeedbackSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_FEEDBACK_SETTINGS };
  const current = getUserFeedbackSettings();
  const merged: UserFeedbackSettings = { ...current, ...settings };
  try {
    localStorage.setItem(FEEDBACK_SETTINGS_KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
  return merged;
}

export function triggerVibration(pattern: number | number[] = [200, 100, 200]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext; })
        .AudioContext ||
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext; })
        .webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioContext) {
      sharedAudioContext = new Ctor();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

type SoundType = 'success' | 'notify' | 'alert';

export function playSound(type: SoundType): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // ignore
  }

  const beep = (frequency: number, startOffset: number, duration: number, waveform: OscillatorType, gainPeak = 0.25) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveform;
    osc.frequency.setValueAtTime(frequency, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (type === 'success') {
    beep(1320, 0, 0.18, 'sine', 0.3);
  } else if (type === 'notify') {
    beep(880, 0, 0.12, 'sine', 0.25);
    beep(1175, 0.14, 0.22, 'sine', 0.25);
  } else if (type === 'alert') {
    beep(1046, 0, 0.1, 'square', 0.2);
    beep(1046, 0.14, 0.1, 'square', 0.2);
    beep(1046, 0.28, 0.1, 'square', 0.2);
  }
}

export function sendBrowserNotification(title: string, body: string, tag?: string): void {
  if (typeof window === 'undefined') return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-72.png',
      tag: tag || 'longge-order',
      requireInteraction: false,
    });
  } catch {
    // ignore
  }
}

export interface NotificationSummary {
  todayCount: number;
  tomorrowCount: number;
  pendingCount: number;
  todayOrders: Order[];
  tomorrowOrders: Order[];
  pendingOrders: Order[];
}

export function summarizeOrders(orders: Order[]): NotificationSummary {
  const today = getToday();
  const tomorrow = getTomorrow();
  const todayOrders = orders.filter((o) => o.useDate === today);
  const tomorrowOrders = orders.filter((o) => o.useDate === tomorrow);
  const pendingOrders = orders.filter((o) => o.status === OrderStatus.待处理);
  return {
    todayCount: todayOrders.length,
    tomorrowCount: tomorrowOrders.length,
    pendingCount: pendingOrders.length,
    todayOrders,
    tomorrowOrders,
    pendingOrders,
  };
}

function activeStatuses(status: OrderStatus): boolean {
  return (
    status === OrderStatus.待处理 ||
    status === OrderStatus.已核销
  );
}

/**
 * 触发一次通知检查：
 * - 若今日有订单（已取消以外的状态），推一条通知
 * - 若明日有订单，推一条提醒
 * - 对每个订单提醒（基于 id 记录）
 */
export function runNotificationCheck(
  orders: Order[],
  options: { force?: boolean } = {}
): {
  sentToday: number;
  sentTomorrow: number;
  sentPending: number;
  totalCount: number;
  summary: NotificationSummary;
} {
  const summary = summarizeOrders(orders);
  const notified = getNotifiedIds();
  const settings = getUserFeedbackSettings();
  let sentToday = 0;
  let sentTomorrow = 0;
  let sentPending = 0;
  const { force = false } = options;

  const shouldNotify = settings.browserNotify;
  const shouldVibrate = settings.vibration;
  const shouldSound = settings.sound;

  summary.todayOrders.forEach((o) => {
    if (!activeStatuses(o.status)) return;
    if (force || !notified.has(`today-${o.id}`)) {
      if (shouldNotify) {
        sendBrowserNotification(
          '今日订单提醒',
          `${o.productName} · ${o.totalCount}人 · ${o.contactName || ''} ${o.contactPhone || ''}`,
          `today-${o.id}`
        );
      }
      notified.add(`today-${o.id}`);
      sentToday += 1;
    }
  });

  summary.tomorrowOrders.forEach((o) => {
    if (!activeStatuses(o.status)) return;
    if (force || !notified.has(`tomorrow-${o.id}`)) {
      if (shouldNotify) {
        sendBrowserNotification(
          '明日订单提醒',
          `${o.productName} · ${o.totalCount}人，请提前准备`,
          `tomorrow-${o.id}`
        );
      }
      notified.add(`tomorrow-${o.id}`);
      sentTomorrow += 1;
    }
  });

  summary.pendingOrders.forEach((o) => {
    if (force || !notified.has(`pending-${o.id}`)) {
      if (shouldNotify) {
        sendBrowserNotification(
          '待处理订单提醒',
          `${o.productName} · 请尽快处理`,
          `pending-${o.id}`
        );
      }
      notified.add(`pending-${o.id}`);
      sentPending += 1;
    }
  });

  saveNotifiedIds(notified);
  if (sentToday + sentTomorrow + sentPending > 0) {
    if (shouldVibrate) triggerVibration([200, 100, 200]);
    if (shouldSound) playSound('notify');
  }
  const totalCount = summary.todayCount + summary.tomorrowCount + summary.pendingCount;
  return { sentToday, sentTomorrow, sentPending, totalCount, summary };
}

export function startNotificationScheduler(
  getOrders: () => Order[],
  intervalMinutes: number = 30
): () => void {
  if (typeof window === 'undefined') return () => {};
  const tick = () => {
    const orders = getOrders();
    runNotificationCheck(orders);
  };
  tick();
  const timer = window.setInterval(tick, intervalMinutes * 60 * 1000);
  return () => window.clearInterval(timer);
}

export function clearNotifiedCache(): void {
  try {
    localStorage.removeItem(NOTIFIED_KEY);
  } catch {
    // ignore
  }
}

export function fireSuccessFeedback(label?: string): void {
  const settings = getUserFeedbackSettings();
  if (settings.vibration) triggerVibration([300, 100, 300]);
  if (settings.sound) playSound('success');
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(
      'success-flash',
      JSON.stringify({ label: label || '', ts: Date.now() })
    );
    } catch {
      // ignore
    }
  }
}

function todayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isTimePassed(alarmTime: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(alarmTime)) return false;
  const [hh, mm] = alarmTime.split(':').map((x) => parseInt(x, 10));
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= hh * 60 + mm;
}

export function startMorningAlarmScheduler(
  getOrders: () => Order[],
  loadOrdersCallback?: () => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const check = () => {
    const settings = getUserFeedbackSettings();
    if (!settings.morningAlarmEnabled) return;

    const today = todayDateString();
    let lastFired = '';
    try {
      lastFired = localStorage.getItem(MORNING_ALARM_LAST_FIRED_KEY) || '';
    } catch {
      lastFired = '';
    }
    if (lastFired === today) return;
    if (!isTimePassed(settings.morningAlarmTime)) return;

    const orders = getOrders();
    const tomorrow = getTomorrow();
    const tomorrowOrders = orders.filter(
      (o) => o.useDate === tomorrow && activeStatuses(o.status)
    );

    if (tomorrowOrders.length > 0) {
      if (settings.browserNotify) {
        sendBrowserNotification(
          '明日订单提醒',
          `明日有 ${tomorrowOrders.length} 单，请提前准备`,
          `morning-alarm-${today}`
        );
      }
      if (settings.vibration) triggerVibration([300, 100, 300]);
      if (settings.sound) playSound('alert');
      try {
        localStorage.setItem(MORNING_ALARM_LAST_FIRED_KEY, today);
      } catch {
        // ignore
      }
    } else {
      try {
        localStorage.setItem(MORNING_ALARM_LAST_FIRED_KEY, today);
      } catch {
        // ignore
      }
    }
  };

  if (loadOrdersCallback && typeof loadOrdersCallback === 'function') {
    try {
      loadOrdersCallback();
    } catch {
      // ignore
    }
  }
  check();
  const timer = window.setInterval(check, 24 * 60 * 60 * 1000);
  return () => window.clearInterval(timer);
}
