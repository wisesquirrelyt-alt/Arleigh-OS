import type { CalendarEvent, Task } from '../types';

let notifiedSet = new Set<string>();

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  try {
    const perm = await Notification.requestPermission();
    return perm === 'granted';
  } catch {
    return false;
  }
}

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermissionStatus(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function sendBrowserNotification(title: string, options?: NotificationOptions): boolean {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(title, {
      icon: '/icon.png',
      badge: '/icon.png',
      ...options,
    });
    return true;
  } catch (err) {
    console.warn('Failed to dispatch browser notification:', err);
    return false;
  }
}

// Check for upcoming events and tasks due soon (within 30 minutes)
export function checkUpcomingReminders(events: CalendarEvent[], tasks: Task[]): { id: string; title: string; type: 'event' | 'task'; timeText: string }[] {
  const now = new Date();
  const currentYMD = now.toISOString().split('T')[0];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const alerts: { id: string; title: string; type: 'event' | 'task'; timeText: string }[] = [];

  // Check Calendar Events for today
  events.forEach((ev) => {
    if (ev.startDate === currentYMD && ev.startTime && !notifiedSet.has(`event_${ev.id}`)) {
      const [h, m] = ev.startTime.split(':').map(Number);
      const evMinutes = h * 60 + m;
      const diff = evMinutes - currentMinutes;

      // Notify if within 30 minutes and hasn't passed by more than 5 minutes
      if (diff >= -5 && diff <= 30) {
        notifiedSet.add(`event_${ev.id}`);
        const timeText = diff <= 0 ? 'Starting now!' : `in ${diff} min (${ev.startTime})`;
        alerts.push({
          id: ev.id,
          title: ev.title,
          type: 'event',
          timeText,
        });
        sendBrowserNotification(`Reminder: ${ev.title}`, {
          body: `Starts ${timeText} • ${ev.category.toUpperCase()}`,
        });
      }
    }
  });

  // Check Tasks with due dates today and due times
  tasks.forEach((t) => {
    if (!t.completed && t.dueDate === currentYMD && t.dueTime && !notifiedSet.has(`task_${t.id}`)) {
      const [h, m] = t.dueTime.split(':').map(Number);
      const taskMinutes = h * 60 + m;
      const diff = taskMinutes - currentMinutes;

      if (diff >= -5 && diff <= 30) {
        notifiedSet.add(`task_${t.id}`);
        const timeText = diff <= 0 ? 'Due now!' : `due in ${diff} min (${t.dueTime})`;
        alerts.push({
          id: t.id,
          title: t.title,
          type: 'task',
          timeText,
        });
        sendBrowserNotification(`Task Due Soon: ${t.title}`, {
          body: `${timeText} • ${t.subject || 'General'}`,
        });
      }
    }
  });

  return alerts;
}
