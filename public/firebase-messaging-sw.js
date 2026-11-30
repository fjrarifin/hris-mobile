/* HRIS Mobile PWA + Web Push Service Worker (iOS 16.4+ & Web) */
self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { notification: { title: 'Notifikasi HRIS', body: event.data ? event.data.text() : '' } }
  }

  const notification = payload.notification || {}
  const data = payload.data || {}
  const title = notification.title || data.title || 'Notifikasi HRIS'
  const body = notification.body || data.message || ''

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/app-icon.png',
      badge: '/app-icon.png',
      data: {
        mobile_path: data.mobile_path || data.path || '/notifications',
      },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const rawPath = event.notification?.data?.mobile_path || '/notifications'
  const targetPath = typeof rawPath === 'string' && rawPath.startsWith('/') ? rawPath : '/notifications'

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus()
          if ('navigate' in client) {
            return client.navigate(targetPath)
          }
          return client
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetPath)
      }
      return undefined
    }),
  )
})
