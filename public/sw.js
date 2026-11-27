// Service worker mínimo — habilita la instalación de la PWA y las notificaciones locales
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
