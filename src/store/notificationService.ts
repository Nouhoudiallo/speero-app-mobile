import { Notification } from './types';

class NotificationService {
  private listeners: ((notification: Notification) => void)[] = [];

  subscribe(listener: (notification: Notification) => void) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify(notification: Omit<Notification, 'id' | 'timestamp'>) {
    const fullNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    };

    this.listeners.forEach(listener => listener(fullNotification));
  }

  success(title: string, message: string) {
    this.notify({
      type: 'success',
      title,
      message,
    });
  }

  error(title: string, message: string, persistent = false) {
    this.notify({
      type: 'error',
      title,
      message,
      persistent,
    });
  }

  warning(title: string, message: string) {
    this.notify({
      type: 'warning',
      title,
      message,
    });
  }

  info(title: string, message: string) {
    this.notify({
      type: 'info',
      title,
      message,
    });
  }
}

export const notificationService = new NotificationService();
