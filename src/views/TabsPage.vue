<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet></ion-router-outlet>

      <ion-tab-bar slot="bottom" class="custom-tab-bar">
        <ion-tab-button tab="home" href="/tabs/home" class="tab-btn">
          <ion-icon :icon="homeOutline" />
          <ion-label>Beranda</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="attendance" href="/tabs/attendance" class="tab-btn">
          <ion-icon :icon="fingerPrintOutline" />
          <ion-label>Absensi</ion-label>
        </ion-tab-button>

        <button type="button" class="center-attendance-tab" aria-label="Absen sekarang" @click="openSelfAttendance">
          <span class="center-attendance-btn">
            <ion-icon :icon="cameraOutline" />
          </span>
          <span class="center-attendance-label">Absen</span>
        </button>

        <ion-tab-button tab="nova" href="/tabs/nova" class="tab-btn">
          <ion-icon :icon="chatbubbleEllipsesOutline" />
          <ion-label>Nova</ion-label>
        </ion-tab-button>

        <ion-tab-button tab="profile" href="/tabs/profile" class="tab-btn" @click="openOwnProfile">
          <span class="tab-profile-avatar">
            <SecureImage v-if="profilePhoto" :src="profilePhoto" alt="Foto profil" />
            <span v-else class="tab-profile-initials">{{ profileInitials }}</span>
          </span>
          <ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>

    <!-- Self Attendance Modal -->
    <ion-modal :is-open="showModal" @didDismiss="closeSelfAttendance" class="qr-modal">
      <div class="qr-modal-content">
        <div class="qr-modal-header">
          <h2>Self Absensi</h2>
          <button class="close-btn" @click="closeSelfAttendance">✕</button>
        </div>

        <!-- Camera Area (Active State) -->
        <div v-if="!attendanceSuccess" class="qr-scanner-area">
          <video v-show="cameraActive" ref="videoRef" autoplay playsinline muted class="camera-feed" />
          <canvas ref="canvasRef" style="display:none" />

          <!-- Face scanner oval overlay -->
          <div v-if="cameraActive" class="scan-overlay">
            <div class="face-guide">
              <div class="pulse-ring"></div>
            </div>
            <p class="scan-hint">Posisikan wajah Anda di dalam lingkaran</p>
          </div>

          <div v-if="!cameraActive && !cameraError" class="camera-loading">
            <div class="spinner" />
            <p>Memulai kamera depan...</p>
          </div>

          <div v-if="cameraError" class="camera-error">
            <p>{{ cameraError }}</p>
            <button class="retry-btn" @click="startCamera">Coba Lagi</button>
          </div>
        </div>

        <!-- Success State View -->
        <div v-else class="success-attendance-view">
          <div class="success-header">
            <div class="success-icon-wrap">
              <ion-icon :icon="checkmarkCircleOutline" class="success-icon" />
            </div>
            <h3>Absensi Berhasil!</h3>
            <p>{{ todayStatusLabel }}</p>
          </div>

          <div class="success-card">
            <div class="selfie-preview-wrap">
              <img :src="capturedPhoto" alt="Foto Absen" class="selfie-preview" />
            </div>

            <div class="success-details">
              <div class="detail-row">
                <span class="detail-label">Status</span>
                <span class="detail-val status-chip" :class="attendanceType === 'Masuk' ? 'arrival' : 'departure'">
                  {{ attendanceType }}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Tanggal</span>
                <span class="detail-val">{{ successDateLabel }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Waktu</span>
                <span class="detail-val text-blue">{{ successTimeLabel }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Lokasi</span>
                <span class="detail-val">{{ successLocationLabel }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Footer Actions -->
        <div class="qr-modal-actions">
          <!-- Real-time clock and location info when active -->
          <div v-if="!attendanceSuccess" class="attendance-info-strip">
            <div class="info-time">{{ liveTime }}</div>
            <div class="info-gps" :class="{ 'gps-active': Boolean(gpsCoords) }">
              <span class="gps-pulse" v-if="gpsLoading"></span>
              <span>{{ gpsStatusText }}</span>
            </div>
          </div>

          <div v-if="!attendanceSuccess" class="attendance-type-badge">
            <span :class="['attendance-type-pill', attendanceType === 'Masuk' ? 'arrival' : 'departure']">
              Tipe Absen: {{ attendanceType }}
            </span>
          </div>

          <button 
            v-if="!attendanceSuccess" 
            class="capture-btn" 
            :disabled="!cameraActive || gpsLoading || !gpsCoords"
            @click="takeSelfieAndAbsen"
          >
            <ion-icon :icon="cameraOutline" />
            Ambil Foto & Absen
          </button>
          <button v-else class="done-btn" @click="closeSelfAttendance">
            Selesai
          </button>
        </div>
      </div>
    </ion-modal>

  </ion-page>
</template>

<script setup lang="ts">
import {
  IonIcon,
  IonLabel,
  IonModal,
  IonPage,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/vue'
import {
  chatbubbleEllipsesOutline,
  fingerPrintOutline,
  homeOutline,
  cameraOutline,
  checkmarkCircleOutline,
} from 'ionicons/icons'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SecureImage from '@/components/SecureImage.vue'
import { getStaffDashboard } from '@/services/staff'
import { apiErrorMessage } from '@/services/api'
import { showAppAlert } from '@/services/alerts'
import { authState } from '@/services/auth'
import {
  ATTENDANCE_CENTER,
  attendanceDistanceMeters,
  getSelfAttendanceLogs,
  isInsideAttendanceRadius,
  saveSelfAttendanceLog,
  saveSelfAttendanceToBackend,
} from '@/services/attendance'

const showModal = ref(false)
const router = useRouter()
const route = useRoute()
const cameraActive = ref(false)
const cameraError = ref('')
const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const stream = ref<MediaStream | null>(null)

const gpsLoading = ref(false)
const gpsCoords = ref<{ latitude: number; longitude: number } | null>(null)
const gpsStatusText = ref('Mendeteksi lokasi GPS...')
const gpsInsideRadius = ref(false)
const liveTime = ref('')

const attendanceSuccess = ref(false)
const capturedPhoto = ref('')
const successDateLabel = ref('')
const successTimeLabel = ref('')
const successLocationLabel = ref('')
const todayStatusLabel = ref('Absen Masuk Berhasil!')
const attendanceType = ref<'Masuk' | 'Pulang'>('Masuk')
const profilePhoto = computed(() => authState.user?.photo_url || '')
const attendanceRadiusRequired = computed(() => authState.user?.attendance_radius_required !== false)
const profileInitials = computed(() =>
  (authState.user?.name || authState.user?.username || 'P')
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase(),
)

let clockInterval: any = null

function openOwnProfile() {
  const resetToOwnProfile = () => {
    if (route.path === '/tabs/profile' && route.query.nik) {
      void router.replace({ path: '/tabs/profile', query: {} })
    }
  }

  resetToOwnProfile()
  window.setTimeout(resetToOwnProfile, 50)
  window.dispatchEvent(new CustomEvent('open-own-profile'))
}

function startClock() {
  const updateClock = () => {
    const now = new Date()
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
    const dateStr = now.toLocaleDateString('id-ID', options)
    const timeStr = now.toTimeString().split(' ')[0]
    liveTime.value = `${dateStr} - ${timeStr} WIB`
  }
  updateClock()
  clockInterval = setInterval(updateClock, 1000)
}

function stopClock() {
  if (clockInterval) {
    clearInterval(clockInterval)
    clockInterval = null
  }
}

function getGPSLocation() {
  gpsLoading.value = true
  gpsStatusText.value = 'Mendeteksi koordinat GPS...'
  gpsCoords.value = null
  gpsInsideRadius.value = false

  if (!navigator.geolocation) {
    gpsStatusText.value = 'GPS tidak tersedia di perangkat ini.'
    gpsLoading.value = false
    return
  }

  const options = {
    enableHighAccuracy: true,
    timeout: 8000,
    maximumAge: 0,
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude
      const lon = position.coords.longitude
      const acc = Math.round(position.coords.accuracy)
      const distance = Math.round(attendanceDistanceMeters(lat, lon))
      gpsCoords.value = { latitude: lat, longitude: lon }
      gpsInsideRadius.value = isInsideAttendanceRadius(lat, lon)
      gpsStatusText.value = `Lokasi GPS: ${lat.toFixed(5)}, ${lon.toFixed(5)} (${distance}m dari ${ATTENDANCE_CENTER.name}, akurasi ${acc}m)`
      gpsLoading.value = false
    },
    (error) => {
      console.warn('Geolocation error:', error)
      gpsStatusText.value = 'Lokasi GPS tidak dapat dibaca. Aktifkan izin lokasi lalu coba lagi.'
      gpsLoading.value = false
    },
    options
  )
}

function waitForSelfAttendanceLocation() {
  getGPSLocation()

  return new Promise<void>((resolve) => {
    const timeout = window.setTimeout(resolve, 9000)
    const stop = watch(
      () => gpsLoading.value,
      (loading) => {
        if (!loading) {
          window.clearTimeout(timeout)
          stop()
          resolve()
        }
      },
    )

    if (!gpsLoading.value) {
      window.clearTimeout(timeout)
      stop()
      resolve()
    }
  })
}

async function openSelfAttendance() {
  if (!authState.user?.allow_mobile_attendance) {
    void showAppAlert({
      header: 'Akses Ditolak',
      message: 'Fitur absensi mobile dinonaktifkan untuk akun Anda. Silakan hubungi IT Administrator.',
      type: 'warning'
    })
    return
  }

  if (await recentlyCheckedIn()) {
    void showAppAlert({
      header: 'Absen Masuk Sudah Tercatat',
      message: 'Silakan tunggu minimal 5 menit setelah absen masuk sebelum melakukan absen pulang.',
      type: 'warning',
    })
    return
  }

  showModal.value = true
  cameraActive.value = false
  cameraError.value = ''
  attendanceSuccess.value = false
  capturedPhoto.value = ''
  gpsCoords.value = null
  gpsInsideRadius.value = false
  attendanceType.value = 'Masuk'
  todayStatusLabel.value = 'Absen Masuk Berhasil!'

  startClock()
  await waitForSelfAttendanceLocation()
  await determineAttendanceType()
  await startCamera()
}

async function recentlyCheckedIn() {
  const today = new Date().toISOString().slice(0, 10)
  const now = Date.now()
  const fiveMinutes = 5 * 60 * 1000
  const localLogs = getSelfAttendanceLogs()
    .filter((log) => log.date === today)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))

  if (localLogs.length === 1 && now - new Date(localLogs[0].timestamp).getTime() < fiveMinutes) {
    return true
  }

  try {
    const dashboard = await getStaffDashboard({ force: true })
    const todayEntry = dashboard.weekly_attendance.days.find((day) => day.date === today)

    if (!todayEntry?.scan_in || todayEntry.scan_out) {
      return false
    }

    const scanInAt = todayScanTime(todayEntry.scan_in)

    return scanInAt !== null && now - scanInAt.getTime() < fiveMinutes
  } catch {
    return false
  }
}

function todayScanTime(value: string) {
  const match = value.match(/^(\d{2}):(\d{2})(?::(\d{2}))?/)

  if (!match) {
    return null
  }

  const date = new Date()
  date.setHours(Number(match[1]), Number(match[2]), Number(match[3] || 0), 0)

  return date
}

async function determineAttendanceType() {
  const today = new Date().toISOString().slice(0, 10)
  const localLogs = getSelfAttendanceLogs().filter((log) => log.date === today)

  try {
    const dashboard = await getStaffDashboard()
    const todayEntry = dashboard.weekly_attendance.days.find((day) => day.date === today)
    const hasBackendScan = !!todayEntry?.scan_in
    const shouldUsePulang = hasBackendScan || localLogs.length > 0

    if (shouldUsePulang) {
      attendanceType.value = 'Pulang'
      todayStatusLabel.value = 'Absen Pulang Berhasil!'
    }
  } catch {
    if (localLogs.length > 0) {
      attendanceType.value = 'Pulang'
      todayStatusLabel.value = 'Absen Pulang Berhasil!'
    }
  }
}

async function startCamera() {
  try {
    cameraError.value = ''
    const mediaStream = await navigator.mediaDevices.getUserMedia({
      video: { 
        facingMode: 'user', // Front camera for selfie
        width: { ideal: 640 }, 
        height: { ideal: 640 } 
      },
      audio: false,
    })
    
    stream.value = mediaStream
    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream
      cameraActive.value = true
    }
  } catch (err: any) {
    console.error('Camera error:', err)
    cameraError.value = err?.name === 'NotAllowedError'
      ? 'Akses kamera ditolak. Izinkan kamera di pengaturan browser.'
      : 'Kamera tidak dapat diakses.'
    void showAppAlert({
      header: 'Kamera Tidak Aktif',
      message: cameraError.value,
      type: 'warning',
    })
  }
}

function stopCamera() {
  if (stream.value) {
    stream.value.getTracks().forEach((track) => track.stop())
    stream.value = null
  }
  cameraActive.value = false
}

function closeSelfAttendance() {
  stopCamera()
  stopClock()
  showModal.value = false
}

onMounted(() => {
  window.addEventListener('open-self-attendance', openSelfAttendance)
})

onUnmounted(() => {
  window.removeEventListener('open-self-attendance', openSelfAttendance)
})

async function takeSelfieAndAbsen() {
  const canvas = canvasRef.value
  const video = videoRef.value

  if (!gpsCoords.value) {
    await showAppAlert({
      header: 'Lokasi Belum Terdeteksi',
      message: 'Aktifkan GPS dan izinkan akses lokasi sebelum melakukan absensi.',
      type: 'warning',
    })
    return
  }

  const distance = Math.round(attendanceDistanceMeters(gpsCoords.value.latitude, gpsCoords.value.longitude))
  
  if (canvas && video && cameraActive.value) {
    const context = canvas.getContext('2d')
    if (context) {
      const sourceWidth = video.videoWidth || 640
      const sourceHeight = video.videoHeight || 480
      const maxDimension = 1280
      const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight))
      const width = Math.max(1, Math.round(sourceWidth * scale))
      const height = Math.max(1, Math.round(sourceHeight * scale))
      
      canvas.width = width
      canvas.height = height
      
      // Mirror horizontally for natural selfie capture
      context.translate(width, 0)
      context.scale(-1, 1)
      context.drawImage(video, 0, 0, width, height)
      context.setTransform(1, 0, 0, 1, 0, 0) // reset
      
      const photoDataUrl = canvas.toDataURL('image/jpeg', 0.72)
      const lat = gpsCoords.value.latitude
      const lon = gpsCoords.value.longitude

        try {
          const response = await saveSelfAttendanceToBackend(photoDataUrl, lat, lon)
          attendanceType.value = response.attendance_type
          todayStatusLabel.value = `Absen ${response.attendance_type} Berhasil!`

          const newLog = saveSelfAttendanceLog(photoDataUrl, lat, lon)
          const dateObj = new Date(newLog.timestamp)
        successDateLabel.value = dateObj.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          weekday: 'long',
        })
        successTimeLabel.value = `${newLog.time} WIB`
        successLocationLabel.value = `${lat.toFixed(5)}, ${lon.toFixed(5)}`

        capturedPhoto.value = photoDataUrl
        attendanceSuccess.value = true
        stopCamera()
        window.dispatchEvent(new CustomEvent('attendance-submitted'))
      } catch (error: any) {
        cameraError.value = apiErrorMessage(error, 'Gagal mengirim absensi. Coba lagi.')
        void showAppAlert({
          header: 'Absensi Gagal',
          message: cameraError.value,
          type: 'danger',
        })
      }
    }
  }
}
</script>

<style scoped>
/* Android Bottom Navigation Bar */
.custom-tab-bar {
  --background: var(--hris-surface);
  --border: 1px solid var(--hris-border);
  height: calc(64px + env(safe-area-inset-bottom));
  padding-top: 4px;
  padding-bottom: env(safe-area-inset-bottom);
  box-shadow: 0 -1px 3px rgba(15, 23, 42, 0.05);
  position: relative;
  overflow: visible !important;
  contain: none !important;
}

.tab-btn {
  --color: var(--hris-text-muted);
  --color-selected: var(--ion-color-primary);
  --padding-start: 2px;
  --padding-end: 2px;
}

.tab-btn ion-label {
  font-size: 11px;
  font-weight: 600;
  margin-top: 2px;
}

.center-attendance-tab {
  position: relative;
  flex: 1;
  max-width: 84px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding: 0 4px 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.center-attendance-btn {
  position: absolute;
  top: -18px;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--ion-color-primary);
  border: 3px solid var(--hris-surface);
  box-shadow: 0 3px 10px rgba(29, 78, 216, 0.28);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: #FFFFFF;
}

.center-attendance-tab:active .center-attendance-btn {
  background: var(--ion-color-primary-shade);
  transform: scale(0.96);
}

.center-attendance-btn ion-icon {
  font-size: 22px;
}

.center-attendance-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--ion-color-primary);
  line-height: 1.2;
}

.tab-profile-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--hris-primary-soft);
  border: 1px solid var(--hris-border);
  margin-bottom: 2px;
}

.tab-profile-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tab-profile-initials {
  font-size: 10px;
  font-weight: 700;
  color: var(--hris-primary-text);
}

/* Self Attendance Modal */
.qr-modal {
  --height: 92%;
  --border-radius: 20px 20px 0 0;
}

.qr-modal-content {
  background: var(--hris-surface);
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
  color: var(--hris-text-dark);
}

.qr-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.qr-modal-header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--hris-text-dark);
}

.close-btn {
  background: var(--hris-soft-surface-2);
  border: 1px solid var(--hris-border);
  color: var(--hris-text-dark);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.qr-scanner-area {
  flex: 1;
  border-radius: 14px;
  overflow: hidden;
  position: relative;
  background: #0F172A;
  display: flex;
  align-items: center;
  justify-content: center;
}

.camera-feed {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.camera-loading,
.camera-error {
  text-align: center;
  padding: 16px;
  color: #CBD5E1;
  font-size: 13px;
}

.spinner {
  width: 36px;
  height: 36px;
  border: 3px solid rgba(255, 255, 255, 0.2);
  border-top-color: #FFFFFF;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 12px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.retry-btn {
  margin-top: 12px;
  background: var(--ion-color-primary);
  color: #FFFFFF;
  border: none;
  border-radius: 8px;
  padding: 10px 18px;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
}

.scan-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.face-guide {
  width: 220px;
  height: 220px;
  border: 3px dashed rgba(255, 255, 255, 0.75);
  border-radius: 50%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pulse-ring {
  position: absolute;
  inset: -4px;
  border: 2px solid rgba(255, 255, 255, 0.55);
  border-radius: 50%;
}

.scan-hint {
  margin-top: 20px;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.65);
  font-size: 13px;
  color: #FFFFFF;
  font-weight: 500;
}

/* Success View */
.success-attendance-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 12px 0;
  text-align: center;
}

.success-header {
  margin-bottom: 16px;
}

.success-icon-wrap {
  width: 56px;
  height: 56px;
  background: var(--hris-status-success-bg);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 10px;
}

.success-icon {
  font-size: 36px;
  color: var(--hris-status-success-text);
}

.success-header h3 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  color: var(--hris-text-dark);
}

.success-header p {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--hris-status-success-text);
  font-weight: 600;
}

.success-card {
  background: var(--hris-surface-subtle);
  border: 1px solid var(--hris-border);
  border-radius: 14px;
  padding: 16px;
  width: 100%;
  max-width: 320px;
  margin-bottom: 12px;
}

.selfie-preview-wrap {
  width: 104px;
  height: 104px;
  border-radius: 50%;
  overflow: hidden;
  margin: 0 auto 14px;
  border: 2px solid var(--ion-color-primary);
}

.selfie-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.success-details {
  display: grid;
  gap: 10px;
  text-align: left;
  border-top: 1px solid var(--hris-border);
  padding-top: 12px;
}

.detail-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}

.detail-label {
  color: var(--hris-text-muted);
  font-weight: 500;
}

.detail-val {
  color: var(--hris-text-dark);
  font-weight: 600;
  text-align: right;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.status-chip.arrival {
  background: var(--hris-status-success-bg);
  color: var(--hris-status-success-text);
}

.status-chip.departure {
  background: var(--hris-status-warning-bg);
  color: var(--hris-status-warning-text);
}

.text-blue {
  color: var(--ion-color-primary) !important;
}

/* Modal Footer Actions */
.qr-modal-actions {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.attendance-info-strip {
  text-align: center;
  background: var(--hris-surface-subtle);
  border: 1px solid var(--hris-border);
  padding: 10px 12px;
  border-radius: 10px;
}

.info-time {
  font-size: 13px;
  font-weight: 700;
  color: var(--hris-text-dark);
  margin-bottom: 4px;
}

.info-gps {
  font-size: 12px;
  color: var(--hris-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 500;
}

.info-gps.gps-active {
  color: var(--hris-status-success-text);
}

.attendance-type-badge {
  text-align: center;
}

.attendance-type-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.attendance-type-pill.arrival {
  background: var(--hris-status-success-bg);
  color: var(--hris-status-success-text);
}

.attendance-type-pill.departure {
  background: var(--hris-status-warning-bg);
  color: var(--hris-status-warning-text);
}

.gps-pulse {
  width: 8px;
  height: 8px;
  background: var(--ion-color-primary);
  border-radius: 50%;
  animation: gps-pulse-anim 1s infinite alternate;
}

@keyframes gps-pulse-anim {
  0% { opacity: 0.35; }
  100% { opacity: 1; }
}

.capture-btn {
  width: 100%;
  min-height: 48px;
  padding: 12px 16px;
  background: var(--hris-primary-button-bg);
  border: none;
  border-radius: 10px;
  color: #FFFFFF;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.capture-btn:active {
  background: var(--hris-primary-button-bg-active);
}

.capture-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.done-btn {
  width: 100%;
  min-height: 48px;
  padding: 12px 16px;
  background: var(--ion-color-success);
  border: none;
  border-radius: 10px;
  color: #FFFFFF;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}
</style>
