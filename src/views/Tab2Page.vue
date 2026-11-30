<template>
  <ion-page>
    <ion-content fullscreen class="mobile-page">
      <ion-refresher slot="fixed" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <header class="android-topbar">
        <h1 class="android-topbar-title">Kehadiran</h1>
        <button
          v-if="activeFilter === 'custom'"
          type="button"
          class="topbar-reset-btn"
          @click="resetFilters"
        >
          Reset
        </button>
      </header>

      <main class="page-shell">
        <!-- Compact Period Filter Chips -->
        <section class="filter-bar">
          <div class="quick-filter-row" aria-label="Filter cepat absensi">
            <button
              v-for="option in quickFilterOptions"
              :key="option.value"
              type="button"
              class="quick-filter-chip"
              :class="{ 'quick-filter-chip--active': activeFilter === option.value }"
              @click="selectQuickFilter(option.value)"
            >
              {{ option.label }}
            </button>
          </div>
          <p class="period-caption">{{ filterLabel }}</p>
        </section>

        <!-- Custom Date Range Panel (only shown when Kustom is active) -->
        <form v-if="activeFilter === 'custom'" class="custom-filter-card" @submit.prevent="loadAttendance()">
          <div class="custom-filter-grid">
            <label class="filter-field">
              <span>Tanggal Awal</span>
              <input v-model="filters.start_date" type="date" @input="markCustomFilter" />
            </label>
            <label class="filter-field">
              <span>Tanggal Akhir</span>
              <input v-model="filters.end_date" type="date" @input="markCustomFilter" />
            </label>
          </div>
          <ion-button type="submit" expand="block" class="apply-button" :disabled="loading">
            {{ loading ? 'Memuat...' : 'Tampilkan' }}
          </ion-button>
        </form>

        <!-- Single Unified Summary Bar -->
        <section v-if="hasLoaded" class="summary-bar">
          <div class="summary-cell">
            <strong>{{ attendance?.summary.attendance_days ?? 0 }}</strong>
            <span>Total Hari</span>
          </div>
          <div class="summary-cell">
            <strong class="text-success">{{ attendance?.summary.complete_days ?? 0 }}</strong>
            <span>Lengkap</span>
          </div>
          <div class="summary-cell">
            <strong class="text-warning">{{ attendance?.summary.incomplete_days ?? 0 }}</strong>
            <span>Belum Lengkap</span>
          </div>
        </section>

        <!-- Attendance Log List -->
        <section class="log-section">
          <div v-if="!hasLoaded && !loading" class="empty-state">
            Pilih rentang tanggal lalu tekan <strong>Tampilkan</strong>.
          </div>
          <div v-else-if="loading" class="empty-state">Memuat data kehadiran...</div>
          <div v-else-if="!records.length" class="empty-state">
            Tidak ada data kehadiran pada periode ini.
          </div>

          <div v-else class="log-list">
            <article v-for="day in records" :key="day.date" class="log-item">
              <div class="log-date">
                <strong>{{ dayNumber(day.date) }}</strong>
                <span>{{ dayMonthShort(day.date) }}</span>
              </div>

              <div class="log-body">
                <div class="log-times">
                  <span class="time-pair">
                    <small>Masuk</small>
                    <strong>{{ formatTime(day.scan_in) || '--:--' }}</strong>
                  </span>
                  <span class="time-sep" aria-hidden="true">·</span>
                  <span class="time-pair">
                    <small>Pulang</small>
                    <strong>{{ formatTime(day.scan_out) || '--:--' }}</strong>
                  </span>
                </div>

                <p class="log-meta">
                  {{ statusMeta(day).label }} · {{ scheduleText(day) }}
                </p>

                <p v-if="day.is_corrected" class="correction-note">
                  Koreksi HRD: {{ day.correction_notes || 'Diperbaiki otomatis oleh HRD' }}
                </p>
              </div>

              <span class="status-badge" :class="statusMeta(day).className">
                {{ statusMeta(day).code }}
              </span>
            </article>
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonContent,
  IonPage,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/vue'
import type { RefresherCustomEvent } from '@ionic/vue'
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage } from '@/services/api'
import { getStaffAttendance, type StaffAttendanceRecord, type StaffAttendanceResponse } from '@/services/staff'
import { formatTime, getAttendanceStatusMeta } from '@/utils/formatters'

const route = useRoute()
const attendance = ref<StaffAttendanceResponse | null>(null)
const loading = ref(false)
const hasLoaded = ref(false)
type AttendanceQuickFilter = '7d' | '30d' | 'month' | 'custom'
const activeFilter = ref<AttendanceQuickFilter>('7d')
const filters = reactive({
  start_date: '',
  end_date: '',
})

const records = computed<StaffAttendanceRecord[]>(() => attendance.value?.records || [])
const quickFilterOptions: Array<{ label: string; value: AttendanceQuickFilter }> = [
  { label: '7 hari', value: '7d' },
  { label: '30 hari', value: '30d' },
  { label: 'Bulan ini', value: 'month' },
  { label: 'Kustom', value: 'custom' },
]

const filterLabel = computed(() => {
  if (filters.start_date && filters.end_date) {
    return `${formatDateLong(filters.start_date)} - ${formatDateLong(filters.end_date)}`
  }

  if (filters.start_date) {
    return `Mulai ${formatDateLong(filters.start_date)}`
  }

  if (filters.end_date) {
    return `Sampai ${formatDateLong(filters.end_date)}`
  }

  return 'Pilih tanggal awal dan tanggal akhir'
})

function currentMonthRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)

  return {
    start_date: dateKey(start),
    end_date: dateKey(end),
  }
}

function recentDaysRange(days: number) {
  const now = new Date()
  const start = new Date(now)
  start.setDate(now.getDate() - (days - 1))

  return {
    start_date: dateKey(start),
    end_date: dateKey(now),
  }
}

function rangeForFilter(filter: AttendanceQuickFilter) {
  if (filter === '7d') return recentDaysRange(7)
  if (filter === '30d') return recentDaysRange(30)
  if (filter === 'month') return currentMonthRange()

  return {
    start_date: filters.start_date,
    end_date: filters.end_date,
  }
}

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDateLong(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function dayNumber(value: string) {
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit' }).format(new Date(value))
}

function dayMonthShort(value: string) {
  const date = new Date(value)
  const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(date)
  const month = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date)
  return `${weekday}, ${month}`
}

function scheduleText(day: StaffAttendanceRecord) {
  if (!day.schedule_code) {
    return '-'
  }

  if (day.schedule_start_time && day.schedule_end_time) {
    const start = day.schedule_start_time.slice(0, 5)
    const end = day.schedule_end_time.slice(0, 5)
    return `${day.schedule_code} (${start} - ${end})`
  }

  return day.schedule_code
}

function statusMeta(day: StaffAttendanceRecord) {
  const isComplete = day.is_complete || (day.scan_in !== null && day.scan_out !== null)
  return getAttendanceStatusMeta(day.status, isComplete, false)
}

async function loadAttendance(force = false) {
  loading.value = true

  try {
    const fallback = activeFilter.value === 'custom' ? currentMonthRange() : rangeForFilter(activeFilter.value)
    const start_date = filters.start_date || fallback.start_date
    const end_date = filters.end_date || fallback.end_date

    if (!filters.start_date) {
      filters.start_date = start_date
    }

    if (!filters.end_date) {
      filters.end_date = end_date
    }

    attendance.value = await getStaffAttendance(start_date, end_date, {
      force,
      range: activeFilter.value,
    })
    filters.start_date = attendance.value.filters.start_date
    filters.end_date = attendance.value.filters.end_date
    hasLoaded.value = true
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Memuat Absensi',
      message: apiErrorMessage(error, 'Data absensi tidak dapat dimuat.'),
      type: 'danger',
    })
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  void selectQuickFilter('7d', true)
}

async function selectQuickFilter(filter: AttendanceQuickFilter, force = false) {
  activeFilter.value = filter

  if (filter !== 'custom') {
    const range = rangeForFilter(filter)
    filters.start_date = range.start_date
    filters.end_date = range.end_date
    await loadAttendance(force)
  }
}

function markCustomFilter() {
  activeFilter.value = 'custom'
}

function applyQueryFilters() {
  const startDate = typeof route.query.start_date === 'string' ? route.query.start_date : ''
  const endDate = typeof route.query.end_date === 'string' ? route.query.end_date : ''

  if (!startDate && !endDate) {
    return false
  }

  filters.start_date = startDate || endDate
  filters.end_date = endDate || startDate
  activeFilter.value = 'custom'

  return true
}

function handleAttendanceSubmitted() {
  void loadAttendance(true)
}

watch(
  () => route.fullPath,
  () => {
    if (applyQueryFilters()) {
      void loadAttendance()
    }
  },
)

async function refresh(event: RefresherCustomEvent) {
  if (hasLoaded.value) {
    await loadAttendance(true)
  }

  event.target.complete()
}

onMounted(() => {
  if (applyQueryFilters()) {
    void loadAttendance()
  } else {
    void selectQuickFilter('7d')
  }

  window.addEventListener('attendance-submitted', handleAttendanceSubmitted)
})

onUnmounted(() => {
  window.removeEventListener('attendance-submitted', handleAttendanceSubmitted)
})
</script>

<style scoped>
.mobile-page {
  --background: var(--hris-bg);
}

.topbar-reset-btn {
  border: 0;
  background: transparent;
  padding: 8px 10px;
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.page-shell {
  padding: 12px 16px 32px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.quick-filter-row {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.quick-filter-row::-webkit-scrollbar {
  display: none;
}

.quick-filter-chip {
  flex: 0 0 auto;
  min-height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-secondary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.quick-filter-chip--active {
  border-color: var(--ion-color-primary);
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
}

.period-caption {
  margin: 0 0 0 2px;
  font-size: 12px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

/* Custom Date Picker Panel */
.custom-filter-card {
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  box-shadow: var(--hris-shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.custom-filter-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.filter-field {
  display: grid;
  gap: 4px;
}

.filter-field span {
  color: var(--hris-text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.filter-field input {
  width: 100%;
  min-height: 44px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--hris-input-border);
  background: var(--hris-input-bg);
  color: var(--hris-text-dark);
  font-size: 13px;
}

.apply-button {
  margin: 0;
  min-height: 44px;
  --border-radius: 8px;
  --background: var(--hris-primary-button-bg);
  --background-activated: var(--hris-primary-button-bg-active);
  --box-shadow: none;
  font-size: 14px;
  font-weight: 600;
  text-transform: none;
}

/* Single Unified Summary Strip */
.summary-bar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.summary-cell {
  padding: 12px 8px;
  text-align: center;
}

.summary-cell + .summary-cell {
  border-left: 1px solid var(--hris-border);
}

.summary-cell strong {
  display: block;
  font-size: 18px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.15;
}

.summary-cell span {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

.text-success {
  color: var(--hris-status-success-text) !important;
}

.text-warning {
  color: var(--hris-status-warning-text) !important;
}

/* Grouped Attendance Log List */
.log-list {
  display: flex;
  flex-direction: column;
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.log-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
}

.log-item + .log-item {
  border-top: 1px solid var(--hris-border);
}

.log-date {
  width: 48px;
  flex-shrink: 0;
  text-align: center;
  padding-right: 10px;
  border-right: 1px solid var(--hris-border);
}

.log-date strong {
  display: block;
  font-size: 17px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.log-date span {
  display: block;
  margin-top: 2px;
  font-size: 10px;
  font-weight: 500;
  color: var(--hris-text-muted);
  white-space: nowrap;
}

.log-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.log-times {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
}

.time-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
}

.time-pair small {
  font-size: 11px;
  color: var(--hris-text-muted);
}

.time-pair strong {
  font-size: 14px;
  font-weight: 700;
  color: var(--hris-text-dark);
  font-variant-numeric: tabular-nums;
}

.time-sep {
  color: var(--hris-text-muted);
}

.log-meta {
  margin: 0;
  font-size: 12px;
  color: var(--hris-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.correction-note {
  margin: 2px 0 0;
  font-size: 11px;
  font-weight: 500;
  color: var(--hris-status-warning-text);
  line-height: 1.35;
}

.status-badge {
  flex-shrink: 0;
  min-width: 34px;
  padding: 4px 8px;
  border-radius: 6px;
  text-align: center;
  font-size: 11px;
  font-weight: 700;
}

.status-success {
  background: var(--hris-status-success-bg);
  color: var(--hris-status-success-text);
}

.status-warning,
.status-leave {
  background: var(--hris-status-warning-bg);
  color: var(--hris-status-warning-text);
}

.status-danger {
  background: var(--hris-status-danger-bg);
  color: var(--hris-status-danger-text);
}

.status-muted {
  background: var(--hris-status-neutral-bg);
  color: var(--hris-status-neutral-text);
}

.status-holiday {
  background: rgba(139, 92, 246, 0.14);
  color: #6D28D9;
}
:root[data-theme="dark"] .status-holiday { color: #C4B5FD; }

.status-permit {
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
}

.status-sick {
  background: rgba(13, 148, 136, 0.14);
  color: #0F766E;
}
:root[data-theme="dark"] .status-sick { color: #5EEAD4; }

.empty-state {
  padding: 28px 16px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-muted);
  text-align: center;
  font-size: 13px;
  line-height: 1.45;
}
</style>
