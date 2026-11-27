const NOTIF_KEY = 'last_moroso_notif'

export function isSupported(): boolean {
  return 'Notification' in window
}

export function getPermission(): NotificationPermission | null {
  if (!isSupported()) return null
  return Notification.permission
}

export async function requestPermission(): Promise<NotificationPermission> {
  if (!isSupported()) return 'denied'
  return Notification.requestPermission()
}

// Dispara la notificación de morosos una sola vez por día
export function checkAndNotify(morososCount: number): void {
  if (!isSupported()) return
  if (Notification.permission !== 'granted') return
  if (morososCount === 0) return
  const today = new Date().toDateString()
  if (localStorage.getItem(NOTIF_KEY) === today) return
  new Notification('First Impulso', {
    body: `${morososCount} cliente${morososCount === 1 ? '' : 's'} sin pagar este mes`,
    icon: '/favicon.svg',
    tag: 'morosos',
  })
  localStorage.setItem(NOTIF_KEY, today)
}
