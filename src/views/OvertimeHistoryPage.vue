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
            <span>Riwayat Karyawan</span>
            <h1>Lembur Saya</h1>
          </div>
        </header>

        <section class="hero-card">
          <span class="hero-eyebrow">Rekap Lembur Pribadi</span>
          <h2>{{ data?.employee.name || 'Rekap Lembur' }}</h2>
          <p>
            Riwayat lembur per periode cut-off (tanggal 25 s/d 24 bulan berikutnya) lengkap dengan durasi, alasan, dan status persetujuan.
          </p>

          <div v-if="data" class="summary-grid">
            <article class="summary-box">
              <span>Disetujui</span>
              <strong>{{ data.summary.approved_duration_label }}</strong>
              <small>{{ data.summary.approved_count }} pengajuan</small>
            </article>
            <article class="summary-box">
              <span>Total</span>
              <strong>{{ data.summary.total_requests }}</strong>
              <small>Sesuai filter periode</small>
            </article>
            <article class="summary-box">
              <span>Menunggu</span>
              <strong class="text-amber">{{ data.summary.pending_count }}</strong>
              <small>Proses atasan / HR</small>
            </article>
            <article class="summary-box">
              <span>Ditolak</span>
              <strong class="text-red">{{ data.summary.rejected_count }}</strong>
              <small>Cek catatan</small>
            </article>
          </div>
        </section>

        <section class="form-card">
          <div class="filter-head">
            <h2>Filter Riwayat</h2>
            <button
              v-if="filters.periodKey || filters.status || filters.search"
              type="button"
              class="reset-link"
              @click="resetFilters"
            >
              Reset
            </button>
          </div>

          <div class="request-form">
            <label>
              <span>Periode Cut-off</span>
              <select v-model="filters.periodKey" @change="() => load()">
                <option value="">Semua Periode</option>
                <option v-for="period in data?.available_periods || []" :key="period.key" :value="period.key">
                  Periode {{ period.label }}
                </option>
              </select>
            </label>

            <div class="field-grid">
              <label>
                <span>Status</span>
                <select v-model="filters.status" @change="() => load()">
                  <option value="">Semua Status</option>
                  <option value="approved">Disetujui</option>
                  <option value="pending">Menunggu</option>
                  <option value="rejected">Ditolak</option>
                </select>
              </label>

              <label>
                <span>Cari</span>
                <input
                  v-model="filters.search"
                  type="search"
                  placeholder="Alasan / pengaju..."
                  @input="handleSearchInput"
                />
              </label>
            </div>
          </div>
        </section>

        <section class="history-section">
          <h2>Daftar Lembur</h2>
          <div v-if="loading" class="empty-card">Memuat riwayat lembur...</div>

          <article v-for="item in data?.items || []" :key="item.id" class="history-card">
            <div class="history-top">
              <div>
                <strong>{{ requestDate(item.date) }}</strong>
                <small class="cutoff-label">Periode {{ item.period_label }}</small>
              </div>
              <span class="status-pill" :class="requestStatusClass(item.status)">
                {{ requestStatusLabel(item.status) }}
              </span>
            </div>

            <div class="overtime-meta">
              <span class="time-chip">
                <ion-icon :icon="timeOutline" />
                {{ item.start_time }} – {{ item.end_time }}
              </span>
              <span class="duration-chip">{{ item.duration_label }}</span>
            </div>

            <p>{{ item.reason }}</p>
            <small>Diajukan oleh: {{ item.requested_by }}</small>

            <p v-if="item.reject_reason" class="reject-note">
              <strong>Alasan ditolak:</strong> {{ item.reject_reason }}
            </p>
          </article>

          <div v-if="!loading && !data?.items?.length" class="empty-card">
            Belum ada riwayat lembur pada filter ini.
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage, IonRefresher, IonRefresherContent } from '@ionic/vue'
import type { RefresherCustomEvent } from '@ionic/vue'
import { arrowBackOutline, timeOutline } from 'ionicons/icons'
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage } from '@/services/api'
import { getStaffOvertimeHistory, type StaffOvertimeHistoryResponse } from '@/services/staff'
import { requestDate, requestStatusClass, requestStatusLabel } from '@/utils/requestFormatters'

const router = useRouter()
const loading = ref(true)
const data = ref<StaffOvertimeHistoryResponse | null>(null)
let searchDebounce: number | null = null

const filters = reactive({
  periodKey: '',
  status: '',
  search: '',
})

async function load() {
  loading.value = true
  try {
    const params: { period_start?: string; period_end?: string; status?: string; search?: string } = {}
    if (filters.periodKey) {
      const [periodStart, periodEnd] = filters.periodKey.split('|')
      if (periodStart) params.period_start = periodStart
      if (periodEnd) params.period_end = periodEnd
    }
    if (filters.status) params.status = filters.status
    if (filters.search.trim()) params.search = filters.search.trim()

    data.value = await getStaffOvertimeHistory(params)
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Memuat Lembur',
      message: apiErrorMessage(error, 'Rekap lembur Anda tidak dapat dimuat.'),
      type: 'danger',
    })
  } finally {
    loading.value = false
  }
}

function handleSearchInput() {
  if (searchDebounce) window.clearTimeout(searchDebounce)
  searchDebounce = window.setTimeout(() => void load(), 300)
}

function resetFilters() {
  filters.periodKey = ''
  filters.status = ''
  filters.search = ''
  void load()
}

async function refresh(event: RefresherCustomEvent) {
  await load()
  event.target.complete()
}

onMounted(() => void load())

onBeforeUnmount(() => {
  if (searchDebounce) window.clearTimeout(searchDebounce)
})
</script>

<style scoped src="./request-page.css"></style>
<style scoped>
.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 12px;
}

.summary-box {
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-surface-subtle);
  padding: 10px 12px;
}

.summary-box span {
  display: block;
  color: var(--hris-text-muted);
  font-size: 12px;
  font-weight: 500;
}

.summary-box strong {
  display: block;
  margin-top: 4px;
  color: var(--hris-text-dark);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.15;
}

.summary-box small {
  display: block;
  margin-top: 2px;
  color: var(--hris-text-muted);
  font-size: 11px;
}

.text-amber {
  color: var(--hris-status-warning-text) !important;
}

.text-red {
  color: var(--hris-status-danger-text) !important;
}

.filter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.filter-head h2 {
  margin: 0;
}

.reset-link {
  border: 0;
  background: transparent;
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  padding: 4px 0;
  cursor: pointer;
}

.cutoff-label {
  margin-top: 2px !important;
  font-size: 12px !important;
}

.overtime-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.time-chip,
.duration-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.time-chip {
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
}

.duration-chip {
  background: var(--hris-soft-surface-2);
  color: var(--hris-text-dark);
}

.reject-note {
  margin-top: 8px !important;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--hris-status-danger-bg);
  color: var(--hris-status-danger-text) !important;
}
</style>
