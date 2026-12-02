<template>
  <ion-page>
    <ion-content fullscreen class="dash-page" :scroll-y="true">
      <ion-refresher slot="fixed" @ionRefresh="refreshHome" :pull-min="60">
        <ion-refresher-content
          pulling-icon="none"
          :refreshing-spinner="null"
        >
          <template #default>
            <div class="refresh-pill-wrap">
              <div class="refresh-pill">
                <span class="dot"></span>
                <span class="dot"></span>
                <span class="dot"></span>
                <span class="refresh-pill-text">Memperbarui...</span>
              </div>
            </div>
          </template>
        </ion-refresher-content>
      </ion-refresher>
      <main class="dash-shell">
        <!-- Clean Native Android Top Bar with HomPim Play Brand -->
        <header class="home-topbar">
          <div class="home-brand">
            <img
              :src="BACKEND_LOGO_URL"
              alt="HomPim Play"
              class="home-brand-logo"
              @error="onBrandLogoError"
            />
            <div class="home-brand-copy">
              <strong>HomPim Play</strong>
              <span>CV. 3 Detik</span>
            </div>
          </div>

          <div class="topbar-actions">
            <button
              type="button"
              class="topbar-icon-btn"
              aria-label="Cari karyawan"
              @click="openEmployeeSearch"
            >
              <ion-icon :icon="searchOutline" />
            </button>
            <button
              type="button"
              class="topbar-icon-btn"
              aria-label="Buka notifikasi"
              @click="openNotifications"
            >
              <ion-icon :icon="notificationsOutline" />
              <span v-if="unreadNotificationTotal" class="notification-badge">{{ unreadNotificationTotal }}</span>
            </button>
          </div>
        </header>

        <!-- Compact Greeting Strip -->
        <button type="button" class="home-user-strip" @click="router.push('/tabs/profile')">
          <span class="home-avatar" aria-hidden="true">
            <SecureImage v-if="employeePhotoUrl" :src="employeePhotoUrl" alt="Foto karyawan" />
            <span v-else>{{ employeeInitials }}</span>
          </span>
          <span class="home-user-copy">
            <small>{{ greetingLabel }}</small>
            <strong>{{ employeeName }}</strong>
            <span>{{ employeeRoleLabel }}</span>
          </span>
        </button>

        <!-- Focal Corporate Blue Attendance Card -->
        <section class="attendance-hero-card">
          <div class="hero-card-top">
            <div>
              <strong class="live-clock">{{ liveClockLabel }}</strong>
              <p class="hero-date">{{ todayDateLabel }}</p>
            </div>
            <span class="hero-status-pill">{{ todayStatusLabel }}</span>
          </div>

          <p class="hero-shift">{{ todayShiftLabel }}</p>

          <div class="hero-times-strip">
            <div class="hero-time-col">
              <span>Masuk</span>
              <strong>{{ formatTime(todayAttendance?.scan_in) || '--:--' }}</strong>
            </div>
            <div class="hero-time-divider" aria-hidden="true" />
            <div class="hero-time-col">
              <span>Pulang</span>
              <strong>{{ formatTime(todayAttendance?.scan_out) || '--:--' }}</strong>
            </div>
          </div>

          <button type="button" class="hero-checkin-btn" @click="triggerSelfAttendance">
            <ion-icon :icon="cameraOutline" />
            <span>{{ attendanceCtaLabel }}</span>
          </button>
        </section>

        <!-- Pending Supervisor Approvals Banner -->
        <button
          v-if="pendingApprovalsCount > 0"
          type="button"
          class="approval-banner"
          @click="router.push('/team-approvals')"
        >
          <span class="approval-banner-icon">
            <ion-icon :icon="checkboxOutline" />
          </span>
          <span class="approval-banner-copy">
            <strong>{{ pendingApprovalsCount }} Pengajuan Menunggu Persetujuan</strong>
            <small>Ketuk untuk memproses pengajuan tim Anda</small>
          </span>
          <ion-icon :icon="chevronForwardOutline" class="approval-banner-chevron" />
        </button>

        <!-- Quick Menu 4x2 Grid -->
        <section class="quick-section">
          <div class="quick-grid">
            <button
              v-for="action in featuredQuickActions"
              :key="action.label"
              type="button"
              class="quick-item"
              @click="openFeature(action)"
            >
              <span class="quick-icon">
                <ion-icon :icon="action.icon" />
              </span>
              <span class="quick-text">{{ action.label }}</span>
            </button>

            <button type="button" class="quick-item" @click="quickMenuOpen = true">
              <span class="quick-icon quick-icon--more">
                <ion-icon :icon="gridOutline" />
              </span>
              <span class="quick-text">Lainnya</span>
            </button>
          </div>
        </section>

        <!-- Real Balance Summary Strip -->
        <section class="balance-section">
          <div class="section-row">
            <h3 class="section-label">Saldo Saya</h3>
          </div>
          <div class="home-balance-strip">
            <button type="button" class="home-balance-cell" @click="router.push('/requests/leave')">
              <strong>{{ dashboard?.summary.leave_balance ?? 0 }}</strong>
              <span>Cuti</span>
            </button>
            <button type="button" class="home-balance-cell" @click="router.push('/requests/public-holiday')">
              <strong>{{ dashboard?.summary.public_holiday_balance ?? 0 }}</strong>
              <span>PH</span>
            </button>
            <button type="button" class="home-balance-cell" @click="router.push('/requests/extra-off')">
              <strong>{{ dashboard?.summary.extra_off_balance ?? 0 }}</strong>
              <span>Extra Off</span>
            </button>
          </div>
        </section>

        <!-- Compact 7-Day Weekly Attendance Strip -->
        <section class="weekly-section">
          <div class="section-row">
            <h3 class="section-label">Kehadiran Minggu Ini</h3>
            <button type="button" class="section-link" @click="calendarModalOpen = true">
              Kalender Bulanan
            </button>
          </div>

          <div class="weekly-card">
            <div class="weekly-strip">
              <button
                v-for="day in weeklyStripDays"
                :key="day.date"
                type="button"
                class="weekly-day"
                :class="[`weekly-day--${day.tone}`, { 'weekly-day--today': day.isToday }]"
                @click="calendarModalOpen = true"
              >
                <span class="weekly-weekday">{{ day.weekday }}</span>
                <strong class="weekly-date">{{ day.dayNum }}</strong>
                <span class="weekly-code">{{ day.code }}</span>
              </button>
            </div>
            <div class="weekly-footer">
              <span>{{ periodAttendanceCount }} hari hadir · Periode {{ attendancePeriodLabel }}</span>
              <button type="button" class="weekly-detail-btn" @click="openPeriodAttendanceHistory">
                Lihat Riwayat
              </button>
            </div>
          </div>
        </section>
      </main>

      <!-- Full Monthly Calendar Sheet Modal -->
      <ion-modal :is-open="calendarModalOpen" class="calendar-sheet-modal" @didDismiss="calendarModalOpen = false">
        <div class="calendar-sheet-shell">
          <header class="android-topbar">
            <button type="button" class="android-topbar-back" aria-label="Tutup" @click="calendarModalOpen = false">
              <ion-icon :icon="arrowBackOutline" />
            </button>
            <h1 class="android-topbar-title">Kalender Kehadiran</h1>
          </header>

          <div class="calendar-sheet-body">
            <section
              class="attendance-panel"
              @touchstart.passive="startCalendarSwipe"
              @touchend.passive="finishCalendarSwipe"
            >
              <div class="attendance-header">
                <div>
                  <h3 class="attendance-title">{{ calendarTitle }}</h3>
                  <p class="attendance-subtitle">
                    {{ calendarAttendanceCount }} hari tercatat, {{ calendarIncompleteCount }} belum lengkap
                  </p>
                </div>

                <div class="calendar-nav">
                  <button
                    type="button"
                    class="calendar-nav-btn"
                    :disabled="calendarLoading"
                    aria-label="Bulan sebelumnya"
                    @click="changeCalendarMonth(-1)"
                  >
                    <ion-icon :icon="chevronBackOutline" />
                  </button>
                  <button
                    type="button"
                    class="calendar-nav-btn"
                    :disabled="calendarLoading"
                    aria-label="Bulan berikutnya"
                    @click="changeCalendarMonth(1)"
                  >
                    <ion-icon :icon="chevronForwardOutline" />
                  </button>
                </div>
              </div>

              <div v-if="calendarLoading" class="loading-state">Memuat kalender...</div>
              <div v-else class="attendance-calendar">
                <div class="calendar-weekdays">
                  <span v-for="day in weekDays" :key="day">{{ day }}</span>
                </div>

                <div class="calendar-grid">
                  <article
                    v-for="day in calendarDays"
                    :key="day.key"
                    :class="[
                      'calendar-cell',
                      day.inMonth ? 'calendar-cell--in-month' : 'calendar-cell--outside',
                      day.status ? `calendar-cell--${day.status}` : '',
                      day.isToday ? 'calendar-cell--today' : '',
                    ]"
                  >
                    <template v-if="day.inMonth">
                      <strong class="calendar-date">{{ day.dateNumber }}</strong>
                      <span v-if="day.code" class="calendar-code">{{ day.code }}</span>
                    </template>
                  </article>
                </div>
              </div>

              <div class="legend-row">
                <span v-for="item in legendItems" :key="item.label" class="legend-item">
                  <span class="legend-dot" :style="{ background: item.color }" />
                  <span class="legend-code">{{ item.code }}</span>
                  <span class="legend-label">{{ item.label }}</span>
                </span>
              </div>
            </section>
          </div>
        </div>
      </ion-modal>

      <ion-modal :is-open="quickMenuOpen" class="quick-menu-modal" @didDismiss="closeQuickMenu">
        <section class="quick-menu-dialog">
          <header class="quick-menu-head">
            <h2>Semua Menu</h2>
            <button type="button" aria-label="Tutup menu cepat" @click="closeQuickMenu">
              <ion-icon :icon="closeOutline" />
            </button>
          </header>

          <div class="quick-menu-grid">
            <button
              v-for="action in quickActions"
              :key="action.label"
              type="button"
              class="quick-menu-item"
              @click="openFeature(action)"
            >
              <span class="quick-icon">
                <ion-icon :icon="action.icon" />
              </span>
              <strong>{{ action.label }}</strong>
              <small>{{ action.hint }}</small>
            </button>
          </div>
        </section>
      </ion-modal>

      <!-- Animated Birthday Celebration Modal -->
      <ion-modal :is-open="birthdayModalOpen" class="birthday-modal" @didDismiss="birthdayModalOpen = false">
        <section class="birthday-card">
          <div class="birthday-banner">
            <div class="confetti-stage" aria-hidden="true">
              <span v-for="n in 14" :key="n" :class="['confetti-piece', `confetti-piece--${n}`]" />
            </div>
            <div class="birthday-badge">
              <ion-icon :icon="giftOutline" />
            </div>
            <p class="birthday-kicker">HomPim Play · CV. 3 Detik</p>
            <h2>Selamat Ulang Tahun!</h2>
          </div>

          <div class="birthday-body">
            <h3>{{ employeeName }}</h3>
            <p>
              Semoga hari istimewa Anda dipenuhi kesehatan, kebahagiaan, kelancaran rezeki, dan kesuksesan bersama tim.
            </p>
            <button type="button" class="birthday-primary-btn" @click="birthdayModalOpen = false">
              Terima Kasih
            </button>
            <button type="button" class="birthday-secondary-btn" @click="openNovaFromBirthday">
              Lihat Ucapan dari Nova
            </button>
          </div>
        </section>
      </ion-modal>

      <ion-modal :is-open="employeeSearchOpen" class="employee-search-modal" @didDismiss="closeEmployeeSearch">
        <section class="employee-search-shell">
          <header class="employee-search-header">
            <button type="button" aria-label="Tutup pencarian" @click="closeEmployeeSearch">
              <ion-icon :icon="chevronBackOutline" />
            </button>
            <label class="employee-search-field">
              <ion-icon :icon="searchOutline" aria-hidden="true" />
              <input
                ref="employeeSearchInput"
                v-model.trim="employeeSearchQuery"
                type="search"
                inputmode="search"
                autocomplete="off"
                placeholder="Cari nama karyawan"
              />
            </label>
          </header>

          <div class="employee-search-body">
            <p v-if="employeeSearchQuery.length < 3" class="employee-search-state">
              Ketik minimal 3 huruf untuk mencari karyawan.
            </p>
            <p v-else-if="employeeSearchLoading" class="employee-search-state">
              Mencari karyawan...
            </p>
            <p v-else-if="employeeSearchError" class="employee-search-state employee-search-state--danger">
              {{ employeeSearchError }}
            </p>
            <p v-else-if="!employeeSearchResults.length" class="employee-search-state">
              Tidak ada karyawan yang cocok.
            </p>

            <button
              v-for="employee in employeeSearchResults"
              :key="employee.nik"
              type="button"
              class="employee-result"
              @click="openEmployeeProfile(employee.nik)"
            >
              <span class="employee-result-avatar">{{ employeeResultInitials(employee.name) }}</span>
              <span class="employee-result-copy">
                <strong>{{ employee.name }}</strong>
                <small>{{ employee.position || 'Karyawan' }} · {{ employee.department || employee.unit || '-' }}</small>
              </span>
              <span class="employee-result-nik">{{ employee.nik }}</span>
            </button>
          </div>
        </section>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonContent,
  IonIcon,
  IonModal,
  IonPage,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/vue'
import type { RefresherCustomEvent } from '@ionic/vue'
import {
  arrowBackOutline,
  briefcaseOutline,
  calendarClearOutline,
  calendarOutline,
  cameraOutline,
  chatbubbleEllipsesOutline,
  chevronBackOutline,
  chevronForwardOutline,
  closeOutline,
  constructOutline,
  documentTextOutline,
  documentAttachOutline,
  fingerPrintOutline,
  giftOutline,
  gridOutline,
  bookOutline,
  checkboxOutline,
  layersOutline,
  notificationsOutline,
  peopleOutline,
  personCircleOutline,
  searchOutline,
  shieldCheckmarkOutline,
  timeOutline,
  timerOutline,
  walletOutline,
} from 'ionicons/icons'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import SecureImage from '@/components/SecureImage.vue'
import { showAppAlert } from '@/services/alerts'
import { BACKEND_LOGO_URL, apiErrorMessage } from '@/services/api'
import { authState, refreshSession } from '@/services/auth'
import {
  getStaffAttendance,
  getStaffDashboard,
  type StaffScheduleRecord,
  type StaffAttendanceResponse,
  type StaffDashboard,
  type StaffEmployeeSearchResult,
  searchStaffEmployees,
} from '@/services/staff'
import { formatTime, weeklyAttendanceLabel } from '@/utils/formatters'
import {
  NOTIFICATIONS_CHANGED_EVENT,
  unreadNotificationCount,
} from '@/services/notifications'
import { checkForAppUpdate } from '@/services/appUpdate'

const router = useRouter()
const dashboard = ref<StaffDashboard | null>(null)
const attendance = ref<StaffAttendanceResponse | null>(null)
const calendarLoading = ref(true)
const calendarMonth = ref(monthKeyFromDate(new Date()))
const currentTime = ref(new Date())
const unreadNotificationTotal = ref(0)
const quickMenuOpen = ref(false)
const employeeSearchOpen = ref(false)
const employeeSearchQuery = ref('')
const employeeSearchResults = ref<StaffEmployeeSearchResult[]>([])
const employeeSearchLoading = ref(false)
const employeeSearchError = ref('')
const employeeSearchInput = ref<HTMLInputElement | null>(null)
let greetingTimer: number | null = null
let calendarSwipeStartX: number | null = null
let calendarSwipeStartY: number | null = null
let employeeSearchTimer: number | null = null
let employeeSearchRequestId = 0

function onBrandLogoError(event: Event) {
  const img = event.target as HTMLImageElement | null
  if (img && !img.src.endsWith('/hris_logo.svg')) {
    img.src = '/hris_logo.svg'
  }
}

function handleAttendanceSubmitted() {
  void loadDashboard(true)
}

const weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

interface CalendarDay {
  key: string
  inMonth: boolean
  dateNumber?: number
  isToday?: boolean
  isFuture?: boolean
  record?: StaffAttendanceResponse['records'][number] | null
  schedule?: StaffScheduleRecord | null
  status?: 'present' | 'warning' | 'absent' | 'future' | 'schedule' | 'holiday' | 'leave' | 'permit' | 'sick'
  code?: string
}

type QuickActionAccess = 'team_schedules' | 'overtime' | 'approvals' | 'subordinates'

interface QuickAction {
  label: string
  hint: string
  icon: string
  path: string
  bg: string
  access?: QuickActionAccess
}

const employeeName = computed(() =>
  dashboard.value?.employee.name || 'Karyawan',
)
const employeeNik = computed(() =>
  dashboard.value?.employee.nik || '-',
)
const employeePhotoUrl = computed(() =>
  dashboard.value?.employee.photo_url || authState.user?.photo_url || '',
)
const employeeInitials = computed(() => {
  const words = employeeName.value.trim().split(/\s+/).filter(Boolean)
  const initials = words.slice(0, 2).map((word) => word.charAt(0)).join('')

  return initials || 'K'
})
const todayAttendance = computed(() => {
  const today = dashboard.value?.as_of_date
  return dashboard.value?.weekly_attendance.days.find((day) => day.date === today)
})
const todaySchedule = computed(() => {
  const today = dashboard.value?.as_of_date

  return today ? schedulesByDate.value.get(today) : undefined
})
const todayDateLabel = computed(() => {
  const date = dashboard.value?.as_of_date ? new Date(dashboard.value.as_of_date) : new Date()

  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
})
const todayShiftLabel = computed(() => {
  const schedule = todaySchedule.value
  const label = schedule?.schedule_label || schedule?.schedule_code
  const start = schedule?.schedule_start_time?.slice(0, 5)
  const end = schedule?.schedule_end_time?.slice(0, 5)
  const range = start && end ? ` [${start} - ${end}]` : ''

  return label ? `Shift: ${label}${range}` : 'Shift: Belum tersedia'
})

const todayStatusLabel = computed(() => {
  const status = todayAttendance.value?.status
  if (status === 'completed' || status === 'late_completed') return 'Selesai'
  return status ? weeklyAttendanceLabel(status) : 'Belum Absen'
})

const greetingLabel = computed(() => {
  const hour = currentTime.value.getHours()

  if (hour >= 4 && hour < 11) return 'Selamat pagi'
  if (hour >= 11 && hour < 15) return 'Selamat siang'
  if (hour >= 15 && hour < 18) return 'Selamat sore'
  return 'Selamat malam'
})

const attendanceCtaLabel = computed(() => {
  if (!todayAttendance.value?.scan_in) return 'Absen Masuk'
  if (!todayAttendance.value?.scan_out) return 'Absen Pulang'
  return 'Absensi Hari Ini'
})

function triggerSelfAttendance() {
  window.dispatchEvent(new CustomEvent('open-self-attendance'))
}

const quickActions = computed<QuickAction[]>(() => [
  { label: 'Absensi', hint: 'Riwayat hadir', icon: fingerPrintOutline, path: '/tabs/attendance', bg: 'var(--hris-primary-soft)' },
  { label: 'Slip Gaji', hint: 'Riwayat & PDF', icon: walletOutline, path: '/payslips', bg: 'var(--hris-primary-soft)' },
  { label: 'Cuti', hint: 'Ajukan cuti', icon: calendarClearOutline, path: '/requests/leave', bg: 'var(--hris-primary-soft)' },
  { label: 'Izin', hint: 'Ajukan izin', icon: documentTextOutline, path: '/requests/permission?type=izin', bg: 'var(--hris-primary-soft)' },
  { label: 'Lembur Saya', hint: 'Rekap lembur', icon: timeOutline, path: '/overtime-history', bg: 'var(--hris-primary-soft)' },
  { label: 'Kontrak', hint: 'Kontrak kerja', icon: documentAttachOutline, path: '/contracts', bg: 'var(--hris-primary-soft)' },
  { label: 'PH', hint: 'Hari libur', icon: shieldCheckmarkOutline, path: '/requests/public-holiday', bg: 'var(--hris-primary-soft)' },
  { label: 'EO', hint: 'Extra off', icon: calendarOutline, path: '/requests/extra-off', bg: 'var(--hris-primary-soft)' },
  { label: 'Work Order', hint: 'Tiket & approval', icon: constructOutline, path: '/work-orders', bg: 'var(--hris-primary-soft)' },
  { label: 'Jobdesk & KPI', hint: 'Tugas & target', icon: briefcaseOutline, path: '/talent', bg: 'var(--hris-primary-soft)' },
  { label: 'Nova AI', hint: 'Asisten HRIS', icon: chatbubbleEllipsesOutline, path: '/tabs/nova', bg: 'var(--hris-primary-soft)' },
  { label: 'Tim Saya', hint: 'Status hari ini', icon: peopleOutline, path: '/team-today', bg: 'var(--hris-primary-soft)', access: 'subordinates' },
  { label: 'Kehadiran Tim', hint: 'Rekap bawahan', icon: fingerPrintOutline, path: '/team-attendances', bg: 'var(--hris-primary-soft)', access: 'subordinates' },
  { label: 'Approval', hint: 'Setujui tim', icon: checkboxOutline, path: '/team-approvals', bg: 'var(--hris-primary-soft)', access: 'approvals' },
  { label: 'Jadwal Tim', hint: 'Shift bawahan', icon: layersOutline, path: '/team-schedules', bg: 'var(--hris-primary-soft)', access: 'team_schedules' },
  { label: 'Lembur Tim', hint: 'Ajukan tim', icon: timerOutline, path: '/requests/overtime', bg: 'var(--hris-primary-soft)', access: 'overtime' },
  { label: 'Profil', hint: 'Data diri', icon: personCircleOutline, path: '/tabs/profile', bg: 'var(--hris-primary-soft)' },
  { label: 'Panduan', hint: 'Bantuan', icon: bookOutline, path: '/guide', bg: 'var(--hris-primary-soft)' },
])

const employeeRoleLabel = computed(() => {
  const pos = dashboard.value?.employee.position
  const dept = dashboard.value?.employee.department
  if (pos && dept) return `${pos} · ${dept}`
  return pos || dept || employeeNik.value
})

const liveClockLabel = computed(() => {
  const timeStr = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(currentTime.value)
  return `${timeStr.replace('.', ':')} WIB`
})

const pendingApprovalsCount = computed(() =>
  dashboard.value?.pending_subordinate_approvals?.length ?? 0,
)

const calendarModalOpen = ref(false)
const birthdayModalOpen = ref(false)

const weeklyStripDays = computed(() => {
  const todayStr = dashboard.value?.as_of_date || dateKeyFromDate(new Date())
  const days = dashboard.value?.weekly_attendance.days || []

  return days.map((day) => {
    const dateObj = new Date(`${day.date}T00:00:00`)
    const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(dateObj)
    const dayNum = String(dateObj.getDate())
    const record = attendanceRecordsByDate.value.get(day.date)
    const schedule = schedulesByDate.value.get(day.date)
    const isFuture = day.date > todayStr
    const isToday = day.date === todayStr
    const rawStatus = (record?.status || day.status || '').toLowerCase()

    let code = '-'
    let tone: 'success' | 'warning' | 'danger' | 'primary' | 'neutral' = 'neutral'

    if (rawStatus === 'public_holiday' || rawStatus === 'ph') {
      code = 'PH'
      tone = 'primary'
    } else if (rawStatus === 'extra_off' || rawStatus === 'eo') {
      code = 'EO'
      tone = 'primary'
    } else if (rawStatus === 'leave' || rawStatus === 'cuti') {
      code = 'C'
      tone = 'warning'
    } else if (rawStatus === 'permission' || rawStatus === 'izin') {
      code = 'I'
      tone = 'primary'
    } else if (rawStatus === 'sick' || rawStatus === 'sakit') {
      code = 'S'
      tone = 'primary'
    } else if (rawStatus === 'holiday' || rawStatus === 'libur' || rawStatus === 'off') {
      code = 'L'
      tone = 'neutral'
    } else if (isFuture) {
      code = schedule?.schedule_code || '-'
      tone = schedule?.schedule_code ? 'primary' : 'neutral'
    } else if (
      rawStatus === 'completed' ||
      rawStatus === 'late_completed' ||
      rawStatus === 'present' ||
      record?.is_complete ||
      (day.scan_in && day.scan_out)
    ) {
      code = 'M'
      tone = 'success'
    } else if (
      rawStatus === 'incomplete' ||
      rawStatus === 'checked_in' ||
      rawStatus === 'in_progress' ||
      record?.scan_in ||
      day.scan_in ||
      day.scan_out
    ) {
      code = 'M'
      tone = 'warning'
    } else if (isToday) {
      code = '-'
      tone = 'neutral'
    } else {
      code = 'A'
      tone = 'danger'
    }

    return {
      date: day.date,
      weekday,
      dayNum,
      code,
      tone,
      isToday,
    }
  })
})

const featuredQuickActions = computed(() => quickActions.value.slice(0, 7))

const attendanceRecordsByDate = computed(
  () => new Map((attendance.value?.records || []).map((record) => [record.date, record])),
)
const schedulesByDate = computed(
  () => new Map((attendance.value?.schedules || []).map((schedule) => [schedule.date, schedule])),
)

const calendarTitle = computed(() =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    monthStartFromKey(calendarMonth.value),
  ),
)

const calendarAttendanceCount = computed(() => attendance.value?.summary.attendance_days ?? 0)
const calendarIncompleteCount = computed(() => attendance.value?.summary.incomplete_days ?? 0)
const periodAttendanceCount = computed(() => dashboard.value?.summary.attendance_days ?? 0)

function formatShortPeriodDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(date)
}

const attendancePeriodLabel = computed(() => {
  const period = dashboard.value?.attendance_period
  if (!period?.start || !period?.end) return '25 - 24'
  return `${formatShortPeriodDate(period.start)} - ${formatShortPeriodDate(period.end)}`
})

function openPeriodAttendanceHistory() {
  const period = dashboard.value?.attendance_period
  if (period?.start && period?.end) {
    void router.push({
      path: '/tabs/attendance',
      query: { start_date: period.start, end_date: period.end },
    })
    return
  }
  void router.push('/tabs/attendance')
}

const calendarDays = computed(() => {
  const start = monthStartFromKey(calendarMonth.value)
  const year = start.getFullYear()
  const month = start.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const leadingDays = (start.getDay() + 6) % 7
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const items: CalendarDay[] = []

  for (let index = 0; index < leadingDays; index += 1) {
    items.push({
      key: `leading-${index}`,
      inMonth: false,
    })
  }

  for (let dateNumber = 1; dateNumber <= daysInMonth; dateNumber += 1) {
    const current = new Date(year, month, dateNumber)
    const key = dateKeyFromDate(current)
    const record = attendanceRecordsByDate.value.get(key)
    const schedule = schedulesByDate.value.get(key)
    const isFuture = current.getTime() > today.getTime()
    const status = resolveCalendarStatus(record, schedule, isFuture)

    items.push({
      key,
      inMonth: true,
      dateNumber,
      isToday: key === dateKeyFromDate(today),
      isFuture,
      record,
      schedule,
      status,
      code: resolveCalendarCode(record, schedule, isFuture),
    })
  }

  while (items.length % 7 !== 0) {
    items.push({
      key: `trailing-${items.length}`,
      inMonth: false,
    })
  }

  return items
})

const legendItems = [
  { code: 'M', label: 'Masuk', color: '#22C55E' },
  { code: 'A', label: 'Alfa / Tidak Hadir', color: '#EF4444' },
  { code: 'PH', label: 'Public Holiday', color: '#A78BFA' },
  { code: 'EO', label: 'Extra Off', color: '#A78BFA' },
  { code: 'C', label: 'Cuti', color: '#FBBF24' },
  { code: 'I', label: 'Izin', color: '#60A5FA' },
  { code: 'S', label: 'Sakit', color: '#14B8A6' },
  { code: 'L', label: 'Libur', color: 'var(--hris-text-secondary)' },
]

function dateKeyFromDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function monthKeyFromDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')

  return `${year}-${month}`
}

function monthStartFromKey(value: string) {
  const [year, month] = value.split('-').map(Number)

  return new Date(year, month - 1, 1)
}

function monthEndFromKey(value: string) {
  const start = monthStartFromKey(value)
  return new Date(start.getFullYear(), start.getMonth() + 1, 0)
}

function resolveCalendarStatus(
  record: StaffAttendanceResponse['records'][number] | undefined,
  schedule: StaffScheduleRecord | undefined,
  isFuture: boolean,
): CalendarDay['status'] {
  const status = record?.status?.toLowerCase()

  if (status === 'public_holiday' || status === 'ph') return 'holiday'
  if (status === 'extra_off' || status === 'eo') return 'holiday'
  if (status === 'leave' || status === 'cuti') return 'leave'
  if (status === 'permission' || status === 'izin') return 'permit'
  if (status === 'sick' || status === 'sakit') return 'sick'

  if (isFuture) {
    return schedule?.schedule_code ? 'schedule' : 'future'
  }

  if (record) {
    return record.is_complete ? 'present' : 'warning'
  }

  return 'absent'
}

function resolveCalendarCode(
  record: StaffAttendanceResponse['records'][number] | undefined,
  schedule: StaffScheduleRecord | undefined,
  isFuture: boolean,
) {
  const status = record?.status?.toLowerCase()
  if (status === 'public_holiday' || status === 'ph') return 'PH'
  if (status === 'extra_off' || status === 'eo') return 'EO'
  if (status === 'leave' || status === 'cuti') return 'C'
  if (status === 'permission' || status === 'izin') return 'I'
  if (status === 'sick' || status === 'sakit') return 'S'
  if (status === 'holiday' || status === 'libur' || status === 'off') return 'L'

  if (isFuture) return schedule?.schedule_code || ''

  return record ? 'M' : 'A'
}

async function loadAttendanceCalendar(force = false) {
  if (!dashboard.value) {
    return
  }

  calendarLoading.value = true

  try {
    const start = monthStartFromKey(calendarMonth.value)
    const end = monthEndFromKey(calendarMonth.value)
    attendance.value = await getStaffAttendance(dateKeyFromDate(start), dateKeyFromDate(end), { force })
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Memuat Kalender',
      message: apiErrorMessage(error, 'Kalender absensi tidak dapat dimuat.'),
      type: 'danger',
    })
  } finally {
    calendarLoading.value = false
  }
}

async function loadDashboard(force = false) {
  try {
    dashboard.value = await getStaffDashboard({ force })
    await showBirthdayGreeting()
    calendarMonth.value = monthKeyFromDate(new Date(dashboard.value.as_of_date))
    await loadAttendanceCalendar(force)
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Memuat Dashboard',
      message: apiErrorMessage(error, 'Ringkasan dashboard tidak dapat dimuat.'),
      type: 'danger',
    })
    calendarLoading.value = false
  }
}

async function refreshHome(event: RefresherCustomEvent) {
  try {
    await checkForAppUpdate({ silent: false })
    await refreshSession()
    await loadDashboard(true)
    await refreshNotificationBadge()
  } catch (error) {
    await showAppAlert({
      header: 'Refresh Gagal',
      message: apiErrorMessage(error, 'Data terbaru tidak dapat dimuat.'),
      type: 'danger',
    })
  } finally {
    event.target.complete()
  }
}

async function showBirthdayGreeting() {
  if (!dashboard.value?.employee.is_birthday_today) return

  const storageKey = `hris_mobile_birthday_greeting:${dashboard.value.employee.nik}:${dashboard.value.as_of_date}`
  if (localStorage.getItem(storageKey)) return

  localStorage.setItem(storageKey, 'shown')
  birthdayModalOpen.value = true
}

function openNovaFromBirthday() {
  birthdayModalOpen.value = false
  void router.push('/tabs/nova')
}

async function changeCalendarMonth(offset: number) {
  const current = monthStartFromKey(calendarMonth.value)
  current.setMonth(current.getMonth() + offset)
  calendarMonth.value = monthKeyFromDate(current)
  await loadAttendanceCalendar()
}

function openNotifications() {
  router.push('/notifications')
}

async function openEmployeeSearch() {
  employeeSearchOpen.value = true
  await nextTick()
  window.setTimeout(() => employeeSearchInput.value?.focus(), 180)
}

function closeEmployeeSearch() {
  employeeSearchOpen.value = false
  employeeSearchQuery.value = ''
  employeeSearchResults.value = []
  employeeSearchError.value = ''
}

function closeQuickMenu() {
  quickMenuOpen.value = false
}

function employeeResultInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()

  return initials || 'K'
}

async function openEmployeeProfile(nik: string) {
  employeeSearchOpen.value = false
  employeeSearchQuery.value = ''
  employeeSearchResults.value = []
  await router.push({ path: '/tabs/profile', query: { nik } })
}

async function refreshNotificationBadge() {
  unreadNotificationTotal.value = await unreadNotificationCount()
}

function startCalendarSwipe(event: TouchEvent) {
  calendarSwipeStartX = event.changedTouches[0]?.clientX ?? null
  calendarSwipeStartY = event.changedTouches[0]?.clientY ?? null
}

function finishCalendarSwipe(event: TouchEvent) {
  if (calendarSwipeStartX === null || calendarSwipeStartY === null || calendarLoading.value) return

  const endX = event.changedTouches[0]?.clientX ?? calendarSwipeStartX
  const endY = event.changedTouches[0]?.clientY ?? calendarSwipeStartY
  const distance = endX - calendarSwipeStartX
  const verticalDistance = endY - calendarSwipeStartY
  calendarSwipeStartX = null
  calendarSwipeStartY = null

  if (Math.abs(distance) < 50 || Math.abs(distance) <= Math.abs(verticalDistance)) return
  void changeCalendarMonth(distance < 0 ? 1 : -1)
}

function hasSupervisorAccess(access?: QuickActionAccess) {
  if (!access) return true
  if (!dashboard.value) return true
  if (access === 'approvals' || access === 'subordinates') return Boolean(dashboard.value.has_subordinates)
  return Boolean(dashboard.value?.supervisor_tools?.[access])
}

async function showSupervisorAccessAlert(action: QuickAction) {
  await showAppAlert({
    header: 'Belum Ada Bawahan',
    message: action.access === 'team_schedules'
      ? 'Menu Jadwal Tim digunakan oleh atasan yang memiliki bawahan langsung atau tidak langsung.'
      : action.access === 'subordinates'
        ? 'Menu Tim Saya digunakan oleh atasan yang memiliki bawahan langsung atau tidak langsung.'
      : action.access === 'approvals'
        ? 'Menu Approval digunakan oleh atasan yang memiliki bawahan.'
      : 'Menu Pengajuan Lembur digunakan oleh atasan yang memiliki bawahan langsung.',
    type: 'warning',
  })
}

function openFeature(action: QuickAction) {
  quickMenuOpen.value = false

  if (!hasSupervisorAccess(action.access)) {
    void showSupervisorAccessAlert(action)
    return
  }

  if (action.path) {
    router.push(action.path)
    return
  }

  void showAppAlert({
    header: action.label,
    message: `${action.label} akan tersedia pada pembaruan berikutnya.`,
    type: 'info',
  })
}

watch(employeeSearchQuery, (query) => {
  employeeSearchError.value = ''
  const requestId = ++employeeSearchRequestId
  if (employeeSearchTimer) {
    window.clearTimeout(employeeSearchTimer)
    employeeSearchTimer = null
  }

  if (query.length < 3) {
    employeeSearchLoading.value = false
    employeeSearchResults.value = []
    return
  }

  employeeSearchLoading.value = true
  employeeSearchTimer = window.setTimeout(async () => {
    try {
      const response = await searchStaffEmployees(query)
      if (requestId === employeeSearchRequestId) {
        employeeSearchResults.value = response.records
      }
    } catch (error) {
      if (requestId === employeeSearchRequestId) {
        employeeSearchError.value = apiErrorMessage(error, 'Pencarian karyawan tidak dapat dimuat.')
        employeeSearchResults.value = []
      }
    } finally {
      if (requestId === employeeSearchRequestId) {
        employeeSearchLoading.value = false
      }
    }
  }, 280)
})

onMounted(() => {
  const updateGreetingTime = () => {
    currentTime.value = new Date()
  }

  updateGreetingTime()
  greetingTimer = window.setInterval(updateGreetingTime, 60000)
  loadDashboard()
  void refreshNotificationBadge()
  window.addEventListener('attendance-submitted', handleAttendanceSubmitted)
  window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshNotificationBadge)
})

onUnmounted(() => {
  if (greetingTimer) {
    window.clearInterval(greetingTimer)
    greetingTimer = null
  }
  if (employeeSearchTimer) {
    window.clearTimeout(employeeSearchTimer)
    employeeSearchTimer = null
  }
  window.removeEventListener('attendance-submitted', handleAttendanceSubmitted)
  window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refreshNotificationBadge)
})
</script>

<style scoped>
.dash-page {
  --background: var(--hris-bg);
}

.dash-shell {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding-bottom: max(20px, env(safe-area-inset-bottom));
  gap: 14px;
}

ion-refresher-content::part(scroll) {
  display: none;
}

.dash-page ion-refresher,
.dash-page ion-refresher-content,
.dash-page ion-refresher-content::part(container) {
  --background: var(--hris-bg);
  background: var(--hris-bg);
  color: var(--hris-text-dark);
}

.refresher-refreshing-icon,
.refresher-pulling-icon {
  display: none !important;
}

.refresh-pill-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 42px;
  padding: max(6px, env(safe-area-inset-top)) 0 8px;
  background: var(--hris-bg);
}

.refresh-pill {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--hris-primary-soft);
  border-radius: 999px;
  padding: 5px 14px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ion-color-primary);
  animation: dotPulse 0.8s ease-in-out infinite alternate;
}

.dot:nth-child(2) { animation-delay: 0.15s; }
.dot:nth-child(3) { animation-delay: 0.3s; }

@keyframes dotPulse {
  from { opacity: 0.35; }
  to { opacity: 1; }
}

.refresh-pill-text {
  font-size: 12px;
  font-weight: 600;
  color: var(--hris-primary-text);
}

/* Clean Native Android Top Bar */
.home-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: max(12px, env(safe-area-inset-top)) 16px 10px;
  background: var(--hris-topbar-bg);
  border-bottom: 1px solid var(--hris-border);
}

.home-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.home-brand-logo {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  object-fit: contain;
  background: var(--hris-surface-subtle);
  border: 1px solid var(--hris-border);
  padding: 2px;
  flex-shrink: 0;
}

.home-brand-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.home-brand-copy strong {
  font-size: 15px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.2;
}

.home-brand-copy span {
  font-size: 11px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

.home-user-strip {
  margin: 0 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 0;
  background: transparent;
  padding: 2px 0;
  text-align: left;
  cursor: pointer;
}

.home-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
  border: 1px solid var(--hris-border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 700;
}

.home-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.home-user-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.home-user-copy small {
  font-size: 11px;
  font-weight: 500;
  color: var(--hris-text-muted);
  line-height: 1.2;
}

.home-user-copy strong {
  font-size: 15px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.home-user-copy span {
  font-size: 11px;
  color: var(--hris-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.topbar-icon-btn {
  position: relative;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 0;
  background: transparent;
  color: var(--hris-text-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.topbar-icon-btn:active {
  background: var(--hris-soft-surface-2);
}

.topbar-icon-btn ion-icon {
  font-size: 21px;
}

.notification-badge {
  position: absolute;
  top: 4px;
  right: 4px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: #DC2626;
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
}

/* Focal Corporate Blue Attendance Card */
.attendance-hero-card {
  margin: 0 16px;
  padding: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, var(--hris-brand-header) 0%, var(--hris-brand-header-end) 100%);
  color: #FFFFFF;
  box-shadow: var(--hris-shadow-md);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.hero-card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.live-clock {
  display: block;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.hero-date {
  margin: 4px 0 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  text-transform: capitalize;
}

.hero-status-pill {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.18);
  color: #FFFFFF;
  font-size: 11px;
  font-weight: 600;
}

.hero-shift {
  margin: -4px 0 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.82);
}

.hero-times-strip {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  padding: 10px 0;
}

.hero-time-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.hero-time-col span {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.8);
}

.hero-time-col strong {
  font-size: 17px;
  font-weight: 700;
  color: #FFFFFF;
  font-variant-numeric: tabular-nums;
}

.hero-time-divider {
  width: 1px;
  height: 28px;
  background: rgba(255, 255, 255, 0.22);
}

.hero-checkin-btn {
  width: 100%;
  min-height: 44px;
  border: 0;
  border-radius: 10px;
  background: #FFFFFF;
  color: #1E3A8A;
  font-size: 14px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.hero-checkin-btn:active {
  opacity: 0.92;
}

.hero-checkin-btn ion-icon {
  font-size: 19px;
}

/* Pending Supervisor Approvals Banner */
.approval-banner {
  margin: 0 16px;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(180, 83, 9, 0.22);
  background: var(--hris-status-warning-bg);
  color: var(--hris-status-warning-text);
  display: flex;
  align-items: center;
  gap: 10px;
  text-align: left;
  cursor: pointer;
}

.approval-banner-icon {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: rgba(180, 83, 9, 0.12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}

.approval-banner-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.approval-banner-copy strong {
  font-size: 13px;
  font-weight: 700;
}

.approval-banner-copy small {
  font-size: 11px;
  opacity: 0.85;
}

.approval-banner-chevron {
  font-size: 18px;
  flex-shrink: 0;
}

/* Quick Menu 4x2 Grid */
.quick-section {
  margin: 0 16px;
  padding: 14px 10px;
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 14px;
  box-shadow: var(--hris-shadow-sm);
}

.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px 6px;
}

.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  padding: 2px;
  cursor: pointer;
  text-align: center;
}

.quick-item:active .quick-icon {
  transform: scale(0.95);
}

.quick-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--hris-primary-soft);
  color: var(--ion-color-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  transition: transform 0.12s ease;
}

.quick-icon--more {
  background: var(--hris-soft-surface-2);
  color: var(--hris-text-secondary);
}

.quick-text {
  font-size: 11px;
  font-weight: 600;
  color: var(--hris-text-dark);
  line-height: 1.25;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Section Headers */
.balance-section,
.weekly-section {
  margin: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.section-label {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--hris-text-dark);
}

.section-link {
  border: 0;
  background: transparent;
  padding: 4px 0;
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

/* Real Balance Summary Strip */
.home-balance-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.home-balance-cell {
  border: 0;
  background: transparent;
  padding: 12px 8px;
  text-align: center;
  cursor: pointer;
}

.home-balance-cell:active {
  background: var(--hris-surface-subtle);
}

.home-balance-cell + .home-balance-cell {
  border-left: 1px solid var(--hris-border);
}

.home-balance-cell strong {
  display: block;
  font-size: 18px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.15;
}

.home-balance-cell span {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

/* Compact 7-Day Weekly Strip */
.weekly-card {
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 14px;
  padding: 12px;
  box-shadow: var(--hris-shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.weekly-strip {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}

.weekly-day {
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-surface-subtle);
  padding: 8px 2px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  cursor: pointer;
}

.weekly-day--today {
  border: 2px solid var(--ion-color-primary);
}

.weekly-weekday {
  font-size: 10px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

.weekly-date {
  font-size: 13px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.1;
}

.weekly-code {
  font-size: 10px;
  font-weight: 700;
  color: var(--hris-text-muted);
}

.weekly-day--success {
  background: var(--hris-status-success-bg);
  border-color: transparent;
}
.weekly-day--success .weekly-code { color: var(--hris-status-success-text); }

.weekly-day--warning {
  background: var(--hris-status-warning-bg);
  border-color: transparent;
}
.weekly-day--warning .weekly-code { color: var(--hris-status-warning-text); }

.weekly-day--danger {
  background: var(--hris-status-danger-bg);
  border-color: transparent;
}
.weekly-day--danger .weekly-code { color: var(--hris-status-danger-text); }

.weekly-day--primary {
  background: var(--hris-primary-soft);
  border-color: transparent;
}
.weekly-day--primary .weekly-code { color: var(--hris-primary-text); }

.weekly-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 10px;
  border-top: 1px solid var(--hris-border);
  font-size: 12px;
  color: var(--hris-text-muted);
}

.weekly-detail-btn {
  border: 0;
  background: transparent;
  padding: 2px 0;
  color: var(--ion-color-primary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

/* Monthly Calendar Sheet Modal */
.calendar-sheet-modal {
  --width: 100%;
  --height: 100%;
  --border-radius: 0;
}

.calendar-sheet-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--hris-bg);
}

.calendar-sheet-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

/* Attendance Calendar Panel */
.attendance-panel {
  margin: 0 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 16px;
  padding: 16px;
  box-shadow: var(--hris-shadow-sm);
}

.attendance-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.attendance-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: var(--hris-text-dark);
  text-transform: capitalize;
}

.attendance-subtitle {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--hris-text-muted);
}

.calendar-nav {
  display: inline-flex;
  gap: 6px;
  flex-shrink: 0;
}

.calendar-nav-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface-subtle);
  color: var(--hris-text-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.calendar-nav-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.calendar-nav-btn ion-icon {
  font-size: 18px;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--hris-text-muted);
  font-size: 13px;
  min-height: 220px;
}

.attendance-calendar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.calendar-weekdays span {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: var(--hris-text-muted);
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 5px;
}

.calendar-cell {
  position: relative;
  aspect-ratio: 1 / 1;
  border-radius: 10px;
  border: 1px solid var(--hris-border);
  padding: 4px;
  background: var(--hris-surface-subtle);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  overflow: hidden;
}

.calendar-cell--outside {
  background: transparent;
  border-color: transparent;
}

.calendar-date {
  font-size: 11px;
  font-weight: 600;
  color: var(--hris-text-dark);
  line-height: 1;
}

.calendar-code {
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  color: var(--hris-text-secondary);
}

.calendar-cell--present {
  background: var(--hris-status-success-bg);
  border-color: transparent;
}
.calendar-cell--present .calendar-code { color: var(--hris-status-success-text); }

.calendar-cell--warning,
.calendar-cell--leave {
  background: var(--hris-status-warning-bg);
  border-color: transparent;
}
.calendar-cell--warning .calendar-code,
.calendar-cell--leave .calendar-code { color: var(--hris-status-warning-text); }

.calendar-cell--absent {
  background: var(--hris-status-danger-bg);
  border-color: transparent;
}
.calendar-cell--absent .calendar-code { color: var(--hris-status-danger-text); }

.calendar-cell--holiday {
  background: rgba(139, 92, 246, 0.14);
  border-color: transparent;
}
.calendar-cell--holiday .calendar-code { color: #6D28D9; }
:root[data-theme="dark"] .calendar-cell--holiday .calendar-code { color: #C4B5FD; }

.calendar-cell--permit,
.calendar-cell--schedule {
  background: var(--hris-primary-soft);
  border-color: transparent;
}
.calendar-cell--permit .calendar-code,
.calendar-cell--schedule .calendar-code { color: var(--hris-primary-text); }

.calendar-cell--sick {
  background: rgba(13, 148, 136, 0.14);
  border-color: transparent;
}
.calendar-cell--sick .calendar-code { color: #0F766E; }
:root[data-theme="dark"] .calendar-cell--sick .calendar-code { color: #5EEAD4; }

.calendar-cell--today {
  border: 2px solid var(--ion-color-primary);
}

.legend-row {
  display: flex;
  gap: 8px 12px;
  flex-wrap: wrap;
  padding-top: 10px;
  border-top: 1px solid var(--hris-border);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--hris-text-muted);
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-code {
  font-weight: 700;
  color: var(--hris-text-dark);
}

/* Quick Menu Modal */
.quick-menu-modal {
  --width: 100%;
  --height: 78%;
  --border-radius: 20px 20px 0 0;
  align-items: flex-end;
}

.quick-menu-dialog {
  height: 100%;
  overflow: auto;
  background: var(--hris-surface);
  color: var(--hris-text-dark);
  padding: 16px;
}

.quick-menu-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--hris-border);
}

.quick-menu-head h2 {
  margin: 0;
  color: var(--hris-text-dark);
  font-size: 18px;
  font-weight: 700;
}

.quick-menu-head button {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface-subtle);
  color: var(--hris-text-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.quick-menu-head ion-icon {
  font-size: 20px;
}

.quick-menu-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.quick-menu-item {
  min-width: 0;
  min-height: 102px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface-subtle);
  color: var(--hris-text-dark);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 6px;
  text-align: center;
  cursor: pointer;
}

.quick-menu-item strong,
.quick-menu-item small {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-menu-item strong {
  color: var(--hris-text-dark);
  font-size: 12px;
  font-weight: 600;
}

.quick-menu-item small {
  color: var(--hris-text-muted);
  font-size: 11px;
  font-weight: 400;
}

/* Employee Search Modal */
.employee-search-modal {
  --width: 100%;
  --height: 100%;
  --border-radius: 0;
}

.employee-search-shell {
  min-height: 100%;
  background: var(--hris-bg);
  color: var(--hris-text-dark);
  display: flex;
  flex-direction: column;
}

.employee-search-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: max(12px, env(safe-area-inset-top)) 12px 12px;
  background: var(--hris-topbar-bg);
  border-bottom: 1px solid var(--hris-border);
}

.employee-search-header > button {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: 0;
  background: transparent;
  color: var(--hris-text-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
}

.employee-search-header ion-icon {
  font-size: 22px;
}

.employee-search-field {
  min-width: 0;
  flex: 1;
  min-height: 44px;
  border: 1px solid var(--hris-input-border);
  border-radius: 10px;
  background: var(--hris-input-bg);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  color: var(--hris-text-muted);
}

.employee-search-field input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--hris-text-dark);
  font-size: 14px;
  font-weight: 500;
}

.employee-search-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
}

.employee-search-state {
  margin: 24px 8px 0;
  color: var(--hris-text-muted);
  font-size: 13px;
  text-align: center;
}

.employee-search-state--danger {
  color: var(--hris-status-danger-text);
}

.employee-result {
  width: 100%;
  min-height: 64px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-dark);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  text-align: left;
  cursor: pointer;
}

.employee-result-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 700;
}

.employee-result-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.employee-result-copy strong,
.employee-result-copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.employee-result-copy strong {
  font-size: 14px;
  font-weight: 600;
}

.employee-result-copy small {
  color: var(--hris-text-muted);
  font-size: 12px;
}

.employee-result-nik {
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--hris-text-muted);
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

/* Animated Birthday Celebration Modal */
.birthday-modal {
  --background: transparent;
  --width: min(90vw, 350px);
  --height: auto;
  --border-radius: 20px;
  --box-shadow: 0 20px 48px rgba(15, 23, 42, 0.28);
}

.birthday-card {
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 20px;
  overflow: hidden;
  text-align: center;
  animation: birthday-card-in 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes birthday-card-in {
  from { opacity: 0; transform: scale(0.92) translateY(14px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.birthday-banner {
  position: relative;
  overflow: hidden;
  padding: 28px 20px 22px;
  background: linear-gradient(135deg, var(--hris-brand-header) 0%, var(--hris-brand-header-end) 100%);
  color: #FFFFFF;
}

.confetti-stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.confetti-piece {
  position: absolute;
  top: -12px;
  width: 7px;
  height: 12px;
  border-radius: 2px;
  opacity: 0;
  animation: confetti-fall 3.2s linear infinite;
}

.confetti-piece--1  { left: 6%;  background: #FBBF24; animation-delay: 0s;    animation-duration: 2.8s; }
.confetti-piece--2  { left: 13%; background: #93C5FD; animation-delay: 0.4s;  animation-duration: 3.1s; }
.confetti-piece--3  { left: 20%; background: #34D399; animation-delay: 0.9s;  animation-duration: 2.7s; }
.confetti-piece--4  { left: 27%; background: #F472B6; animation-delay: 0.2s;  animation-duration: 3.3s; }
.confetti-piece--5  { left: 34%; background: #FDE68A; animation-delay: 1.1s;  animation-duration: 2.9s; }
.confetti-piece--6  { left: 42%; background: #FFFFFF; animation-delay: 0.6s;  animation-duration: 3.0s; }
.confetti-piece--7  { left: 50%; background: #FBBF24; animation-delay: 1.4s;  animation-duration: 2.6s; }
.confetti-piece--8  { left: 58%; background: #60A5FA; animation-delay: 0.3s;  animation-duration: 3.2s; }
.confetti-piece--9  { left: 66%; background: #34D399; animation-delay: 1.2s;  animation-duration: 2.8s; }
.confetti-piece--10 { left: 73%; background: #F472B6; animation-delay: 0.7s;  animation-duration: 3.4s; }
.confetti-piece--11 { left: 80%; background: #FDE68A; animation-delay: 0.1s;  animation-duration: 2.9s; }
.confetti-piece--12 { left: 87%; background: #93C5FD; animation-delay: 1.0s;  animation-duration: 3.1s; }
.confetti-piece--13 { left: 93%; background: #FFFFFF; animation-delay: 0.5s;  animation-duration: 2.7s; }
.confetti-piece--14 { left: 46%; background: #F59E0B; animation-delay: 1.6s;  animation-duration: 3.3s; }

@keyframes confetti-fall {
  0%   { transform: translateY(0) rotate(0deg); opacity: 0; }
  12%  { opacity: 0.92; }
  85%  { opacity: 0.85; }
  100% { transform: translateY(190px) rotate(320deg); opacity: 0; }
}

.birthday-badge {
  position: relative;
  z-index: 1;
  width: 60px;
  height: 60px;
  margin: 0 auto 12px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  border: 2px solid rgba(255, 255, 255, 0.55);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #FDE68A;
  animation: gift-pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 0.12s both;
}

@keyframes gift-pop {
  from { transform: scale(0.5) rotate(-10deg); opacity: 0; }
  to   { transform: scale(1) rotate(0deg); opacity: 1; }
}

.birthday-kicker {
  position: relative;
  z-index: 1;
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.82);
}

.birthday-banner h2 {
  position: relative;
  z-index: 1;
  margin: 4px 0 0;
  font-size: 21px;
  font-weight: 700;
  color: #FFFFFF;
}

.birthday-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.birthday-body h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--hris-text-dark);
}

.birthday-body p {
  margin: 0 0 6px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--hris-text-secondary);
}

.birthday-primary-btn {
  width: 100%;
  min-height: 44px;
  border: 0;
  border-radius: 10px;
  background: var(--hris-primary-button-bg);
  color: #FFFFFF;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.birthday-secondary-btn {
  width: 100%;
  min-height: 40px;
  border: 0;
  background: transparent;
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

@media (prefers-reduced-motion: reduce) {
  .birthday-card,
  .confetti-piece,
  .birthday-badge {
    animation: none;
  }
}
</style>
