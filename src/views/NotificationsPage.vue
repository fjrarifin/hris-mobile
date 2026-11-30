<template>
  <ion-page>
    <ion-content fullscreen class="notifications-page">
      <header class="android-topbar">
        <button type="button" class="android-topbar-back" aria-label="Kembali" @click="goBack">
          <ion-icon :icon="arrowBackOutline" />
        </button>
        <h1 class="android-topbar-title">Notifikasi</h1>
      </header>

      <main class="notifications-shell">

        <section class="summary-card">
          <div class="summary-icon">
            <ion-icon :icon="notificationsOutline" />
          </div>
          <div>
            <p>Histori notifikasi karyawan</p>
            <strong>{{ notifications.length }} notifikasi tersedia</strong>
          </div>
        </section>

        <section class="notification-list" aria-label="Daftar notifikasi">
          <article
            v-for="notification in notifications"
            :key="notification.id"
            class="notification-card"
            :class="{ 'notification-card--read': isRead(notification.id) }"
            role="button"
            tabindex="0"
            @click="openNotification(notification)"
            @keydown.enter="openNotification(notification)"
          >
            <span v-if="!isRead(notification.id)" class="notification-dot" />
            <div class="notification-copy">
              <div class="notification-meta">
                <strong>{{ notification.title }}</strong>
              </div>
              <span class="notification-time">{{ relativeTime(notification.createdAt) }}</span>
              <p>{{ notification.message }}</p>
            </div>
          </article>
          <p v-if="!notifications.length" class="empty-state">Belum ada notifikasi.</p>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonContent,
  IonIcon,
  IonPage,
} from '@ionic/vue'
import {
  arrowBackOutline,
  notificationsOutline,
} from 'ionicons/icons'
import { useRouter } from 'vue-router'
import { onMounted, onUnmounted, ref } from 'vue'
import {
  markNotificationAsRead,
  notificationHistory,
  readNotificationIdsSnapshot,
  type AppNotification,
} from '@/services/notifications'

const router = useRouter()

const notifications = ref<AppNotification[]>([])
const readNotificationIds = ref(new Set<string>())
const currentTime = ref(Date.now())
let relativeTimeTimer: number | undefined

async function loadNotifications() {
  notifications.value = await notificationHistory()
  readNotificationIds.value = readNotificationIdsSnapshot()
}

function isRead(id: string) {
  return notifications.value.find((notification) => notification.id === id)?.readAt
    || readNotificationIds.value.has(id)
}

function relativeTime(createdAt: string) {
  const elapsedSeconds = Math.max(0, Math.floor((currentTime.value - new Date(createdAt).getTime()) / 1000))
  if (elapsedSeconds < 60) return 'Baru saja'

  const elapsedMinutes = Math.floor(elapsedSeconds / 60)
  if (elapsedMinutes < 60) return `${elapsedMinutes} menit lalu`

  const elapsedHours = Math.floor(elapsedMinutes / 60)
  if (elapsedHours < 24) return `${elapsedHours} jam lalu`

  const elapsedDays = Math.floor(elapsedHours / 24)
  return `${elapsedDays} hari lalu`
}

async function openNotification(notification: AppNotification) {
  await markNotificationAsRead(notification.id)
  await loadNotifications()

  if (notification.path) {
    await router.push(notification.path)
  }
}

function goBack() {
  router.back()
}

onMounted(() => {
  void loadNotifications()
  relativeTimeTimer = window.setInterval(() => {
    currentTime.value = Date.now()
  }, 60000)
})

onUnmounted(() => window.clearInterval(relativeTimeTimer))
</script>

<style scoped>
.notifications-page {
  --background: var(--hris-bg);
}

.notifications-shell {
  padding: 14px 16px 32px;
  display: grid;
  align-content: start;
  gap: 12px;
}

.summary-card,
.notification-card {
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  box-shadow: var(--hris-shadow-sm);
}

.notification-card--read {
  opacity: 0.72;
}

.summary-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
}

.summary-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--hris-primary-soft);
  color: var(--ion-color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.summary-icon ion-icon {
  font-size: 20px;
}

.summary-card p {
  margin: 0 0 2px;
  color: var(--hris-text-muted);
  font-size: 12px;
  font-weight: 500;
}

.summary-card strong {
  color: var(--hris-text-dark);
  font-size: 14px;
  font-weight: 700;
}

.notification-list {
  display: grid;
  gap: 8px;
}

.notification-card {
  position: relative;
  display: flex;
  gap: 10px;
  padding: 14px;
  cursor: pointer;
}

.notification-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--ion-color-primary);
  flex-shrink: 0;
}

.notification-copy {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 4px;
}

.notification-meta {
  display: flex;
  align-items: flex-start;
  padding-right: 76px;
}

.notification-meta strong {
  color: var(--hris-text-dark);
  font-size: 14px;
  font-weight: 600;
}

.notification-time {
  position: absolute;
  top: 14px;
  right: 14px;
  color: var(--hris-text-muted);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
}

.notification-copy p {
  margin: 0;
  color: var(--hris-text-secondary);
  font-size: 13px;
  line-height: 1.45;
}

.empty-state {
  margin: 0;
  padding: 24px 16px;
  border-radius: 12px;
  border: 1px dashed var(--hris-border);
  color: var(--hris-text-muted);
  font-size: 13px;
  text-align: center;
}
</style>
