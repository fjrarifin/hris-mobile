<template>
  <ion-page>
    <ion-content fullscreen class="request-page">
      <ion-refresher slot="fixed" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <main class="request-shell">
        <header class="page-header">
          <button type="button" aria-label="Kembali" @click="router.back()">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <div>
            <h1>Kehadiran Tim</h1>
          </div>
          <button
            type="button"
            class="filter-toggle-btn"
            aria-label="Filter tanggal & karyawan"
            @click="filterSheetOpen = true"
          >
            <ion-icon :icon="optionsOutline" />
          </button>
        </header>

        <!-- Status Filter Chips -->
        <section class="status-chips-wrap">
          <div class="status-chips">
            <button
              v-for="opt in statusOptions"
              :key="opt.value"
              type="button"
              class="status-chip"
              :class="{ active: filters.status_filter === opt.value }"
              @click="selectStatus(opt.value)"
            >
              {{ opt.label }}
            </button>
          </div>
          <p class="period-meta">{{ periodSummaryLabel }}</p>
        </section>

        <!-- Compact 4-Column Summary Strip -->
        <section v-if="data" class="team-summary-bar">
          <div class="team-summary-cell">
            <strong>{{ data.summary.present_count }}</strong>
            <span>Hadir</span>
          </div>
          <div class="team-summary-cell">
            <strong class="is-warn">{{ data.summary.late_count }}</strong>
            <span>Kurang Jam</span>
          </div>
          <div class="team-summary-cell">
            <strong class="is-info">{{ data.summary.leave_permission_count }}</strong>
            <span>Cuti/Izin</span>
          </div>
          <div class="team-summary-cell">
            <strong class="is-danger">{{ data.summary.alpha_count }}</strong>
            <span>Alpha</span>
          </div>
        </section>

        <!-- Attendance Log List -->
        <section class="history-section">
          <h2>Riwayat Kehadiran ({{ data?.pagination.total ?? 0 }})</h2>
          <div v-if="loading && !records.length" class="empty-card">Memuat kehadiran tim...</div>
          <div v-else-if="!records.length" class="empty-card">
            Tidak ada data kehadiran tim pada filter ini.
          </div>
          <div v-else class="grouped-list">
            <article v-for="item in records" :key="`${item.nik}-${item.date}`" class="grouped-list-item team-log-row">
              <div class="team-log-top">
                <div class="team-log-person">
                  <strong>{{ item.name }}</strong>
                  <span>{{ formatShortDate(item.date) }} · {{ item.position || item.department || item.nik }}</span>
                </div>
                <span class="status-pill" :class="badgeClass(item)">
                  {{ item.status_code }}
                </span>
              </div>

              <div class="team-log-bottom">
                <span class="team-time-pair">
                  <small>Masuk</small>
                  <strong>{{ formatTime(item.scan_in) || '--:--' }}</strong>
                </span>
                <span class="team-time-sep">·</span>
                <span class="team-time-pair">
                  <small>Pulang</small>
                  <strong>{{ formatTime(item.scan_out) || '--:--' }}</strong>
                </span>
                <span class="team-log-label">{{ item.status_label }}</span>
              </div>
            </article>
          </div>

          <button
            v-if="data && data.pagination.current_page < data.pagination.last_page"
            type="button"
            class="load-more-btn"
            :disabled="loading"
            @click="load(data.pagination.current_page + 1, true)"
          >
            {{ loading ? 'Memuat...' : 'Muat Lebih Banyak' }}
          </button>
        </section>
      </main>

      <!-- Filter Sheet Modal -->
      <ion-modal :is-open="filterSheetOpen" class="form-sheet-modal" @didDismiss="filterSheetOpen = false">
        <div class="form-sheet-shell">
          <header class="android-topbar">
            <button type="button" class="android-topbar-back" aria-label="Tutup" @click="filterSheetOpen = false">
              <ion-icon :icon="arrowBackOutline" />
            </button>
            <h1 class="android-topbar-title">Filter Kehadiran Tim</h1>
          </header>

          <div class="form-sheet-body">
            <section class="form-card">
              <form class="request-form" @submit.prevent="applyFilters">
                <div class="field-grid">
                  <label>
                    <span>Tanggal Awal</span>
                    <input v-model="filters.start_date" type="date" required />
                  </label>
                  <label>
                    <span>Tanggal Akhir</span>
                    <input v-model="filters.end_date" type="date" required />
                  </label>
                </div>

                <label>
                  <span>Karyawan</span>
                  <select v-model="filters.employee_nik">
                    <option value="">Semua Bawahan</option>
                    <option v-for="emp in employees" :key="emp.nik" :value="emp.nik">
                      {{ emp.name }} ({{ emp.nik }})
                    </option>
                  </select>
                </label>

                <label>
                  <span>Cari Nama / NIK</span>
                  <input v-model.trim="filters.q" type="search" placeholder="Ketik nama atau NIK..." />
                </label>

                <ion-button type="submit" expand="block" :disabled="loading">
                  {{ loading ? 'Memuat...' : 'Terapkan Filter' }}
                </ion-button>

                <button type="button" class="reset-filter-btn" @click="resetFilters">
                  Reset ke 7 Hari Terakhir
                </button>
              </form>
            </section>
          </div>
        </div>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonModal, IonPage, IonRefresher, IonRefresherContent } from '@ionic/vue'
import type { RefresherCustomEvent } from '@ionic/vue'
import { arrowBackOutline, optionsOutline } from 'ionicons/icons'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage } from '@/services/api'
import {
  getStaffTeamAttendances,
  type StaffTeamAttendanceRecord,
  type StaffTeamAttendanceResponse,
} from '@/services/staff'
import { formatTime } from '@/utils/formatters'

const router = useRouter()
const data = ref<StaffTeamAttendanceResponse | null>(null)
const records = ref<StaffTeamAttendanceRecord[]>([])
const loading = ref(true)
const filterSheetOpen = ref(false)

function defaultRange() {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - 6)
  return {
    start_date: start.toISOString().slice(0, 10),
    end_date: end.toISOString().slice(0, 10),
  }
}

const initial = defaultRange()
const filters = reactive({
  start_date: initial.start_date,
  end_date: initial.end_date,
  employee_nik: '',
  status_filter: 'all',
  q: '',
})

const statusOptions = [
  { value: 'all', label: 'Semua' },
  { value: 'present', label: 'Hadir' },
  { value: 'attention', label: 'Perlu Perhatian' },
  { value: 'leave_permission', label: 'Cuti / Izin' },
  { value: 'alpha', label: 'Alpha' },
]

const employees = computed(() => data.value?.employees || [])

const periodSummaryLabel = computed(() => {
  const range = `${formatShortDate(filters.start_date)} - ${formatShortDate(filters.end_date)}`
  if (filters.employee_nik) {
    const emp = employees.value.find((item) => item.nik === filters.employee_nik)
    return `${range} · ${emp?.name || filters.employee_nik}`
  }
  return range
})

function formatShortDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function badgeClass(item: StaffTeamAttendanceRecord) {
  if (item.status_code === 'M') return item.has_incomplete_scan || item.is_late ? 'status-pending' : 'status-approved'
  if (item.status_code === 'A') return 'status-rejected'
  return 'status-cancelled'
}

async function load(page = 1, append = false) {
  loading.value = true
  try {
    const response = await getStaffTeamAttendances({
      start_date: filters.start_date,
      end_date: filters.end_date,
      employee_nik: filters.employee_nik || undefined,
      status_filter: filters.status_filter,
      q: filters.q || undefined,
      page,
      per_page: 15,
    })
    data.value = response
    records.value = append ? [...records.value, ...response.records] : response.records
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Memuat Kehadiran Tim',
      message: apiErrorMessage(error, 'Data kehadiran tim tidak dapat dimuat.'),
      type: 'danger',
    })
  } finally {
    loading.value = false
  }
}

function selectStatus(value: string) {
  filters.status_filter = value
  void load(1, false)
}

function applyFilters() {
  filterSheetOpen.value = false
  void load(1, false)
}

function resetFilters() {
  const range = defaultRange()
  filters.start_date = range.start_date
  filters.end_date = range.end_date
  filters.employee_nik = ''
  filters.status_filter = 'all'
  filters.q = ''
  filterSheetOpen.value = false
  void load(1, false)
}

async function refresh(event: RefresherCustomEvent) {
  await load(1, false)
  event.target.complete()
}

onMounted(() => void load(1, false))
</script>

<style scoped src="./request-page.css"></style>
<style scoped>
.filter-toggle-btn {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--hris-text-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  cursor: pointer;
}

.status-chips-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.status-chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.status-chips::-webkit-scrollbar {
  display: none;
}

.status-chip {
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

.status-chip.active {
  border-color: var(--ion-color-primary);
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
}

.period-meta {
  margin: 0 0 0 2px;
  font-size: 12px;
  color: var(--hris-text-muted);
}

.team-summary-bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.team-summary-cell {
  padding: 12px 4px;
  text-align: center;
}

.team-summary-cell + .team-summary-cell {
  border-left: 1px solid var(--hris-border);
}

.team-summary-cell strong {
  display: block;
  font-size: 17px;
  font-weight: 700;
  color: var(--hris-status-success-text);
  line-height: 1.15;
}

.team-summary-cell strong.is-warn { color: var(--hris-status-warning-text); }
.team-summary-cell strong.is-info { color: var(--hris-primary-text); }
.team-summary-cell strong.is-danger { color: var(--hris-status-danger-text); }

.team-summary-cell span {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: var(--hris-text-muted);
}

.team-log-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.team-log-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.team-log-person {
  min-width: 0;
  flex: 1;
}

.team-log-person strong {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--hris-text-dark);
}

.team-log-person span {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  color: var(--hris-text-muted);
}

.team-log-bottom {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px;
}

.team-time-pair {
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
}

.team-time-pair small {
  margin: 0 !important;
  display: inline !important;
  font-size: 11px;
  color: var(--hris-text-muted);
}

.team-time-pair strong {
  font-size: 13px;
  font-weight: 700;
  color: var(--hris-text-dark);
  font-variant-numeric: tabular-nums;
}

.team-time-sep {
  color: var(--hris-text-muted);
}

.team-log-label {
  margin-left: auto;
  font-size: 12px;
  color: var(--hris-text-secondary);
}

.load-more-btn {
  width: 100%;
  min-height: 44px;
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-surface);
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.reset-filter-btn {
  width: 100%;
  min-height: 44px;
  border: 0;
  background: transparent;
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
</style>
