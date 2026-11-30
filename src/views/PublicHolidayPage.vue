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
            <h1>Public Holiday</h1>
          </div>
        </header>

        <!-- Compact Balance Strip -->
        <section class="balance-strip balance-strip--single">
          <div class="balance-single-copy">
            <strong>Saldo PH Tersedia</strong>
            <small>Berlaku 3 bulan kalender hingga tanggal kedaluwarsa.</small>
          </div>
          <div class="balance-single-value">{{ data.balance }}</div>
        </section>

        <button type="button" class="primary-cta-btn" @click="formModalOpen = true">
          <ion-icon :icon="addOutline" />
          <span>Ajukan Public Holiday</span>
        </button>

        <section class="history-section">
          <h2>Riwayat Public Holiday</h2>
          <div v-if="loading" class="empty-card">Memuat riwayat...</div>
          <div v-else-if="!data.requests.length" class="empty-card">Belum ada pengajuan PH.</div>
          <div v-else class="grouped-list">
            <article v-for="item in data.requests" :key="item.id" class="grouped-list-item">
              <div class="history-top">
                <strong>{{ item.holiday?.name || 'Public Holiday' }}</strong>
                <span class="status-pill" :class="requestStatusClass(item.status)">
                  {{ requestStatusLabel(item.status) }}
                </span>
              </div>
              <p>Diambil pada {{ requestDate(item.claim_date) }}</p>
              <button v-if="item.status === 'pending'" type="button" class="cancel-button" @click="remove(item.id)">
                Batalkan pengajuan
              </button>
            </article>
          </div>
        </section>

        <section v-if="data.expired_holidays?.length" class="history-section">
          <h2>PH Kedaluwarsa</h2>
          <div class="grouped-list">
            <article v-for="holiday in data.expired_holidays" :key="`exp-${holiday.id}`" class="grouped-list-item">
              <div class="history-top">
                <strong>{{ holiday.name }}</strong>
                <span class="status-pill status-rejected">Kedaluwarsa</span>
              </div>
              <p>
                Libur {{ requestDate(holiday.holiday_date) }}{{ holiday.expired_at ? ` · Berlaku s/d ${requestDate(holiday.expired_at)}` : '' }}
              </p>
              <small>Hangus karena tidak digunakan hingga tanggal kedaluwarsa.</small>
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
            <h1 class="android-topbar-title">Ajukan Public Holiday</h1>
          </header>

          <div class="form-sheet-body">
            <section class="form-card">
              <form class="request-form" @submit.prevent="submit">
                <label>
                  <span>Pilih Hari Libur</span>
                  <select v-model="form.public_holiday_id" required>
                    <option disabled value="">Pilih Public Holiday</option>
                    <option v-for="holiday in data.holidays" :key="holiday.id" :value="String(holiday.id)">
                      {{ holiday.name }} - {{ requestDate(holiday.holiday_date) }}{{ holiday.expired_at ? ` (s/d ${requestDate(holiday.expired_at)})` : '' }}
                    </option>
                  </select>
                </label>

                <label>
                  <span>Tanggal Pengambilan</span>
                  <input v-model="form.claim_date" type="date" :max="selectedHoliday?.expired_at || undefined" required />
                </label>

                <div v-if="selectedHoliday?.expired_at" class="info-note">
                  Wajib digunakan paling lambat {{ requestDate(selectedHoliday.expired_at) }}.
                </div>

                <ion-button type="submit" expand="block" :disabled="saving">
                  {{ saving ? 'Mengirim...' : 'Kirim Pengajuan PH' }}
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
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage } from '@/services/api'
import { createPublicHoliday, deletePublicHoliday, getPublicHolidays, type PublicHolidayResponse } from '@/services/requests'
import { requestDate, requestStatusClass, requestStatusLabel } from '@/utils/requestFormatters'

const router = useRouter()
const data = ref<PublicHolidayResponse>({ balance: 0, holidays: [], requests: [] })
const form = reactive({ public_holiday_id: '', claim_date: '' })
const selectedHoliday = computed(() =>
  data.value.holidays.find((holiday) => String(holiday.id) === String(form.public_holiday_id)) ?? null
)
const loading = ref(true)
const saving = ref(false)
const formModalOpen = ref(false)

async function load(force = false) {
  loading.value = true
  try {
    data.value = await getPublicHolidays({ force })
  } catch (error) {
    await showAppAlert({ header: 'Gagal Memuat PH', message: apiErrorMessage(error), type: 'danger' })
  } finally {
    loading.value = false
  }
}

async function submit() {
  saving.value = true
  try {
    const response = await createPublicHoliday(form)
    form.public_holiday_id = ''
    form.claim_date = ''
    formModalOpen.value = false
    await load(true)
    await showAppAlert({ header: 'Pengajuan Terkirim', message: response.message, type: 'success' })
  } catch (error) {
    await showAppAlert({ header: 'Pengajuan Gagal', message: apiErrorMessage(error), type: 'danger' })
  } finally {
    saving.value = false
  }
}

async function remove(id: number) {
  if (!window.confirm('Batalkan pengajuan Public Holiday ini?')) return
  try {
    const response = await deletePublicHoliday(id)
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
