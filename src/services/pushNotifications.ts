import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import {
  type ActionPerformed,
  type PushNotificationSchema,
  PushNotifications,
  type Token,
} from '@capacitor/push-notifications'
import { getApps, initializeApp } from 'firebase/app'
import { getMessaging, getToken, isSupported, onMessage, type Messaging } from 'firebase/messaging'
import type { Router } from 'vue-router'
import { apiRequest } from './api'
import { authState } from './auth'
import { NOTIFICATIONS_CHANGED_EVENT } from './notifications'

let initialized = false
let webInitialized = false
let currentToken = ''
let currentPlatform: 'android' | 'web' = 'android'
let navigationInProgress = false
let webMessaging: Messaging | null = null

const firebaseWebConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}

const firebaseVapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY || ''

export function isWebPushConfigured(): boolean {
  return Boolean(
    firebaseWebConfig.apiKey &&
      firebaseWebConfig.projectId &&
      firebaseWebConfig.messagingSenderId &&
      firebaseWebConfig.appId &&
      firebaseVapidKey,
  )
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function getWebPushStatus(): 'unsupported' | 'unconfigured' | 'denied' | 'granted' | 'default' {
  if (typeof window === 'undefined' || Capacitor.isNativePlatform()) return 'unsupported'
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported'
  if (!isWebPushConfigured()) return 'unconfigured'
  return Notification.permission
}

async function getWebMessagingInstance(): Promise<Messaging | null> {
  if (webMessaging) return webMessaging
  if (!isWebPushConfigured()) return null
  const supported = await isSupported().catch(() => false)
  if (!supported) return null

  const app = getApps().length ? getApps()[0] : initializeApp(firebaseWebConfig)
  webMessaging = getMessaging(app)
  return webMessaging
}

async function registerServiceWorkerForPush(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' })
  } catch (error) {
    console.warn('Service worker registration failed:', error)
    return null
  }
}

export async function setupPushNotifications(router: Router) {
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    if (initialized) return
    initialized = true
    currentPlatform = 'android'

    await PushNotifications.addListener('registration', (token: Token) => {
      currentToken = token.value
      void registerMobileToken(token.value, 'android')
    })

    await PushNotifications.addListener('registrationError', (error) => {
      console.warn('Push registration error:', error)
    })

    await PushNotifications.addListener('pushNotificationReceived', (notification: PushNotificationSchema) => {
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT))
      void showForegroundNotification(notification)
    })

    await PushNotifications.addListener('pushNotificationActionPerformed', (event: ActionPerformed) => {
      const data = event.notification.data || {}
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT))
      void openNotificationPath(router, data)
    })

    await LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      const data = event.notification.extra || {}
      window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT))
      void openNotificationPath(router, data)
    })
    return
  }

  // Web / iOS PWA setup
  if (webInitialized || typeof window === 'undefined') return
  webInitialized = true
  currentPlatform = 'web'

  await registerServiceWorkerForPush()

  const messaging = await getWebMessagingInstance()
  if (!messaging) return

  onMessage(messaging, (payload) => {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED_EVENT))
    const title = payload.notification?.title || String(payload.data?.title || 'Notifikasi HRIS')
    const body = payload.notification?.body || String(payload.data?.message || '')
    if (Notification.permission === 'granted' && (title || body)) {
      void navigator.serviceWorker.ready.then((registration) =>
        registration.showNotification(title, {
          body,
          icon: '/app-icon.png',
          data: {
            mobile_path: payload.data?.mobile_path || payload.data?.path || '/notifications',
          },
        }),
      )
    }
  })
}

export async function registerForPushNotifications() {
  if (!authState.token) return

  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    if (!initialized) return

    try {
      await PushNotifications.createChannel({
        id: 'hris_requests',
        name: 'HRIS Pengajuan',
        description: 'Notifikasi pengajuan, approval, dan status HRIS.',
        importance: 5,
        visibility: 1,
        lights: true,
        vibration: true,
      })

      await LocalNotifications.createChannel({
        id: 'hris_requests',
        name: 'HRIS Pengajuan',
        description: 'Notifikasi pengajuan, approval, dan status HRIS.',
        importance: 5,
        visibility: 1,
        lights: true,
        vibration: true,
      })

      let permission = await PushNotifications.checkPermissions()

      if (permission.receive !== 'granted') {
        permission = await PushNotifications.requestPermissions()
      }

      if (permission.receive !== 'granted') {
        return
      }

      const localPermission = await LocalNotifications.checkPermissions()
      if (localPermission.display !== 'granted') {
        await LocalNotifications.requestPermissions()
      }

      await PushNotifications.register()

      if (currentToken) {
        await registerMobileToken(currentToken, 'android')
      }
    } catch (error) {
      console.warn('Push notification setup failed:', error)
    }
    return
  }

  // On Web / iOS PWA: only auto-sync token if user already granted Notification permission.
  if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    await syncWebPushToken()
  }
}

/**
 * Explicit user-gesture trigger required by iOS 16.4+ Safari PWA to request Notification permission.
 */
export async function enableWebPushNotifications(): Promise<{ ok: boolean; message: string }> {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return {
      ok: false,
      message: 'Browser ini belum mendukung Web Push. Di iPhone, pastikan sudah dipasang lewat Add to Home Screen (iOS 16.4+).',
    }
  }

  if (!isWebPushConfigured()) {
    return {
      ok: false,
      message: 'Konfigurasi Firebase Web (VAPID Key) belum diatur di environment aplikasi.',
    }
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    return {
      ok: false,
      message: 'Izin notifikasi ditolak. Aktifkan kembali lewat Pengaturan Notifikasi perangkat Anda.',
    }
  }

  const synced = await syncWebPushToken()
  if (!synced) {
    return {
      ok: false,
      message: 'Gagal mendaftarkan perangkat ke layanan push notification.',
    }
  }

  return {
    ok: true,
    message: 'Notifikasi push berhasil diaktifkan untuk perangkat ini.',
  }
}

async function syncWebPushToken(): Promise<boolean> {
  if (!authState.token) return false
  try {
    const messaging = await getWebMessagingInstance()
    const swRegistration = await registerServiceWorkerForPush()
    if (!messaging || !swRegistration) return false

    const token = await getToken(messaging, {
      vapidKey: firebaseVapidKey,
      serviceWorkerRegistration: swRegistration,
    })

    if (!token) return false
    currentToken = token
    currentPlatform = 'web'
    await registerMobileToken(token, 'web')
    return true
  } catch (error) {
    console.warn('Web push token sync failed:', error)
    return false
  }
}

async function showForegroundNotification(notification: PushNotificationSchema) {
  const title = notification.title || notification.data?.title || 'Notifikasi HRIS'
  const body = notification.body || notification.data?.message || ''

  if (!title && !body) {
    return
  }

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Date.now() % 2147483647,
          title: String(title),
          body: String(body),
          channelId: 'hris_requests',
          extra: notification.data || {},
        },
      ],
    })
  } catch (error) {
    console.warn('Foreground local notification failed:', error)
  }
}

async function openNotificationPath(router: Router, data: Record<string, unknown>) {
  if (navigationInProgress) {
    return
  }

  navigationInProgress = true
  try {
    await router.isReady()
    await router.push(normalizeNotificationPath(data.mobile_path || data.path))
  } catch (error) {
    console.warn('Notification navigation failed:', error)
    try {
      await router.push('/notifications')
    } catch {
      // Keep the app open even when navigation fallback fails.
    }
  } finally {
    setTimeout(() => {
      navigationInProgress = false
    }, 500)
  }
}

function normalizeNotificationPath(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    return '/notifications'
  }

  const path = value.trim()

  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path)
      return `${url.pathname}${url.search}${url.hash}` || '/notifications'
    } catch {
      return '/notifications'
    }
  }

  return path.startsWith('/') ? path : `/${path}`
}

export async function unregisterForPushNotifications() {
  if (!currentToken || !authState.token) {
    return
  }

  try {
    await apiRequest('/notifications/mobile-token', {
      method: 'DELETE',
      token: authState.token,
      body: {
        token: currentToken,
        platform: currentPlatform,
      },
    })
  } catch (error) {
    console.warn('Mobile push token unregister failed:', error)
  }
}

export function sendTestPushNotification() {
  return apiRequest<{ message: string; sent: number; registered_tokens: number }>('/notifications/test-push', {
    method: 'POST',
    token: authState.token,
  })
}

async function registerMobileToken(token: string, platform: 'android' | 'web') {
  if (!authState.token) return

  try {
    await apiRequest('/notifications/mobile-token', {
      method: 'POST',
      token: authState.token,
      body: {
        token,
        platform,
        device_name: navigator.userAgent.slice(0, 120),
      },
    })
  } catch (error) {
    console.warn('Mobile push token registration failed:', error)
  }
}
