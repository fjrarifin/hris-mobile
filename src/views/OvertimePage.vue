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
            <h1>Pengajuan Lembur</h1>
          </div>
        </header>

        <section class="balance-strip balance-strip--single">
          <div class="balance-single-copy">
            <strong>Lembur Tim</strong>
            <small>Durasi 1 sampai 4 jam, diajukan oleh atasan dan diteruskan ke HR.</small>
          </div>
          <div class="balance-single-value">{{ data.subordinates.length }}</div>
        </section>

        <button
          type="button"
          class="primary-cta-btn"
          :disabled="!data.subordinates.length"
          @click="formModalOpen = true"
        >
          <ion-icon :icon="addOutline" />
          <span>Ajukan Lembur</span>
        </button>

        <section class="history-section">
          <h2>Riwayat Pengajuan</h2>
          <div v-if="loading" class="empty-card">Memuat riwayat lembur...</div>
          <div v-else-if="!data.requests.length" class="empty-card">Belum ada pengajuan lembur.</div>
          <div v-else class="grouped-list">
            <article v-for="item in data.requests" :key="item.id" class="grouped-list-item">
              <div class="history-top">
                <strong>{{ requestEmployeeName(item) }}</strong>
                <span class="status-pill" :class="requestStatusClass(item.status)">
                  {{ requestStatusLabel(item.status) }}
                </span>
              </div>
              <p>{{ requestDate(item.date) }} · {{ timeLabel(item.start_time) }} - {{ timeLabel(item.end_time) }}</p>
              <small>{{ item.reason || '-' }}</small>
              <button v-if="item.status === 'pending'" type="button" class="cancel-button" @click="remove(item.id)">
                Batalkan pengajuan
              </button>
            </article>
          </div>
        </section>
      </main>

      <!-- Android Form Sheet Modal -->
      <ion-modal :is-open="formModalOpen" class="form-sheet-modal" @didDismiss="formModalOpen = false">
        <div class="form-sheet-shell">
          <header class="android-topbar">
            <button type="button" class="android-topbar-back" aria-label="Tutup" @click="formModalOpen = false">
              <ion-icon :icon="arrowBackOutline" />
            </button>
            <h1 class="android-topbar-title">Ajukan Lembur</h1>
          </header>

          <div class="form-sheet-body">
            <section class="form-card">
              <form class="request-form" @submit.prevent="submit">
                <div class="employee-picker">
                  <span>Pilih Karyawan ({{ form.employee_niks.length }} dipilih)</span>
                  <div class="employee-list">
                    <label v-for="employee in data.subordinates" :key="employee.nik" class="employee-option">
                      <input v-model="form.employee_niks" type="checkbox" :value="employee.nik" />
                      <span>
                        <strong>{{ employee.nama_karyawan }}</strong>
                        <small>{{ employee.nik }} · {{ employee.jabatan || '-' }}</small>
                      </span>
                    </label>
                  </div>
                  <p v-if="!loading && !data.subordinates.length">Anda belum memiliki bawahan langsung.</p>
                </div>

                <label>
                  <span>Tanggal</span>
                  <input v-model="form.date" type="date" required />
                </label>

                <div class="field-grid">
                  <label>
                    <span>Jam Mulai</span>
                    <input v-model="form.start_time" type="time" required />
                  </label>
                  <label>
                    <span>Jam Selesai</span>
                    <input v-model="form.end_time" type="time" required />
                  </label>
                </div>

                <label>
                  <span>Alasan</span>
                  <textarea v-model="form.reason" rows="3" placeholder="Tuliskan alasan lembur" required />
                </label>

                <ion-button type="submit" expand="block" :disabled="saving || !data.subordinates.length">
                  {{ saving ? 'Mengirim...' : 'Kirim ke HR' }}
                </ion-button>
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
import { addOutline, arrowBackOutline } from 'ionicons/icons'
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage } from '@/services/api'
import {
  createOvertime,
  deleteOvertime,
  getOvertime,
  type OvertimeRequestItem,
  type OvertimeResponse,
} from '@/services/requests'
import { requestDate, requestStatusClass, requestStatusLabel } from '@/utils/requestFormatters'

const router = useRouter()
const data = ref<OvertimeResponse>({ subordinates: [], requests: [] })
const form = reactive({ employee_niks: [] as string[], date: '', start_time: '', end_time: '', reason: '' })
const loading = ref(true)
const saving = ref(false)
const formModalOpen = ref(false)
const noSubordinateNoticeShown = ref(false)

async function load(force = false) {
  loading.value = true
  try {
    data.value = await getOvertime({ force })
    if (!data.value.subordinates.length) {
      await showNoSubordinateNotice()
    }
  } catch (error) {
    await showAppAlert({ header: 'Gagal Memuat Lembur', message: apiErrorMessage(error, 'Data lembur tidak dapat dimuat.'), type: 'danger' })
  } finally {
    loading.value = false
  }
}

async function showNoSubordinateNotice() {
  if (noSubordinateNoticeShown.value) return
  noSubordinateNoticeShown.value = true
  await showAppAlert({
    header: 'Belum Ada Bawahan',
    message: 'Menu Pengajuan Lembur digunakan oleh atasan yang memiliki bawahan langsung.',
    type: 'warning',
  })
}

function resetForm() {
  form.employee_niks = []
  form.date = ''
  form.start_time = ''
  form.end_time = ''
  form.reason = ''
}

function timeLabel(value: string) {
  return value?.slice(0, 5) || '-'
}

function requestEmployeeName(item: OvertimeRequestItem) {
  return item.user?.karyawan?.nama_karyawan || item.user?.name || 'Karyawan'
}

async function submit() {
  if (!form.employee_niks.length) {
    await showAppAlert({ header: 'Pilih Karyawan', message: 'Pilih minimal satu bawahan untuk pengajuan lembur.', type: 'warning' })
    return
  }

  saving.value = true
  try {
    const response = await createOvertime(form)
    resetForm()
    formModalOpen.value = false
    await load(true)
    await showAppAlert({ header: 'Pengajuan Terkirim', message: response.message, type: 'success' })
  } catch (error) {
    await showAppAlert({ header: 'Pengajuan Gagal', message: apiErrorMessage(error, 'Pengajuan lembur tidak dapat dikirim.'), type: 'danger' })
  } finally {
    saving.value = false
  }
}

async function remove(id: number) {
  if (!window.confirm('Batalkan pengajuan lembur ini?')) return
  try {
    const response = await deleteOvertime(id)
    await load(true)
    await showAppAlert({ header: 'Pengajuan Dibatalkan', message: response.message, type: 'success' })
  } catch (error) {
    await showAppAlert({ header: 'Pembatalan Gagal', message: apiErrorMessage(error), type: 'danger' })
  }
}

async function refresh(event: RefresherCustomEvent) {
  await load(true)
  event.target.complete()
}

onMounted(load)
</script>

<style scoped src="./request-page.css"></style>
<style scoped>
.employee-picker {
  display: grid;
  gap: 8px;
}

.employee-picker > span {
  color: var(--hris-text-secondary);
  font-size: 13px;
  font-weight: 600;
}

.employee-picker p {
  margin: 0;
  color: var(--hris-text-muted);
  font-size: 13px;
}

.employee-list {
  max-height: 220px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-surface-subtle);
}

.employee-option {
  display: flex !important;
  align-items: center;
  gap: 10px !important;
  min-height: 48px;
  padding: 10px 12px;
  cursor: pointer;
}

.employee-option + .employee-option {
  border-top: 1px solid var(--hris-border);
}

.employee-option span {
  min-width: 0;
  display: grid;
  gap: 2px;
}

.employee-option strong {
  color: var(--hris-text-dark);
  font-size: 14px;
  font-weight: 600;
}

.employee-option small {
  color: var(--hris-text-muted);
  font-size: 12px;
}
</style>
