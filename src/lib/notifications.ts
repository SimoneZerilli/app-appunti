// Gestione notifiche browser locali per Reminder

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showReminderNotification(title: string, options?: { body?: string; tag?: string }) {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return null;
  }
  try {
    return new Notification(title, {
      body: options?.body ?? 'Promemoria da MyLife Hub',
      tag: options?.tag,
      icon: '/vite.svg',
    });
  } catch {
    return null;
  }
}
