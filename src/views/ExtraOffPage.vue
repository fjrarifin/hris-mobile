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
            <h1>Extra Off</h1>
          </div>
        </header>

        <!-- Compact Balance Strip -->
        <section class="balance-strip balance-strip--single">
          <div class="balance-single-copy">
            <strong>Saldo EO Tersedia</strong>
            <small>Pengganti hari libur dari periode payroll yang tersedia.</small>
          </div>
          <div class="balance-single-value">{{ data.balance }}</div>
        </section>

        <button type="button" class="primary-cta-btn" @click="formModalOpen = true">
          <ion-icon :icon="addOutline" />
          <span>Ajukan Extra Off</span>
        </button>

        <section class="history-section">
          <h2>Riwayat Extra Off</h2>
          <div v-if="loading" class="empty-card">Memuat riwayat...</div>
          <div v-else-if="!data.requests.length" class="empty-card">Belum ada pengajuan EO.</div>
          <div v-else class="grouped-list">
            <article v-for="item in data.requests" :key="item.id" class="grouped-list-item">
              <div class="history-top">
                <strong>{{ requestDate(item.source_period_start) }} - {{ requestDate(item.source_period_end) }}</strong>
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

        <section v-if="data.expired_sources?.length" class="history-section">
          <h2>EO Kedaluwarsa</h2>
          <div class="grouped-list">
            <article v-for="source in data.expired_sources" :key="`exp-${source.source_id ?? source.source_period_start}`" class="grouped-list-item">
              <div class="history-top">
                <strong>{{ source.label }}</strong>
                <span class="status-pill status-rejected">Kedaluwarsa</span>
              </div>
              <p>
                Sisa hangus {{ source.expired_days }} hari{{ source.expired_at ? ` · Berlaku s/d ${requestDate(source.expired_at)}` : '' }}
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
            <h1 class="android-topbar-title">Ajukan Extra Off</h1>
          </header>

          <div class="form-sheet-body">
            <section class="form-card">
              <form class="request-form" @submit.prevent="submit">
                <label>
                  <span>Sumber Saldo EO</span>
                  <select :value="sourceValue" required @change="chooseSource">
                    <option disabled value="">Pilih Periode Payroll</option>
                    <option
                      v-for="source in data.sources"
                      :key="`${source.source_period_start}|${source.source_period_end}|${source.source_id ?? ''}`"
                      :value="`${source.source_period_start}|${source.source_period_end}`"
                    >
                      {{ source.label }} - sisa {{ source.remaining_days }} hari{{ source.expired_at ? ` (Exp: ${requestDate(source.expired_at)})` : '' }}
                    </option>
                  </select>
                </label>

                <label>
                  <span>Tanggal Pengambilan</span>
                  <input v-model="form.claim_date" type="date" required />
                </label>

                <ion-button type="submit" expand="block" :disabled="saving">
                  {{ saving ? 'Mengirim...' : 'Kirim Pengajuan EO' }}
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
import { createExtraOff, deleteExtraOff, getExtraOffs, type ExtraOffResponse } from '@/services/requests'
import { requestDate, requestStatusClass, requestStatusLabel } from '@/utils/requestFormatters'

const router = useRouter()
const data = ref<ExtraOffResponse>({ balance: 0, sources: [], requests: [] })
const form = reactive({ source_period_start: '', source_period_end: '', claim_date: '' })
const loading = ref(true)
const saving = ref(false)
const formModalOpen = ref(false)
const sourceValue = computed(() =>
  form.source_period_start && form.source_period_end ? `${form.source_period_start}|${form.source_period_end}` : '',
)

async function load(force = false) {
  loading.value = true
  try {
    data.value = await getExtraOffs({ force })
  } catch (error) {
    await showAppAlert({ header: 'Gagal Memuat EO', message: apiErrorMessage(error), type: 'danger' })
  } finally {
    loading.value = false
  }
}

function chooseSource(event: Event) {
  const [start, end] = String((event.target as HTMLSelectElement).value).split('|')
  form.source_period_start = start || ''
  form.source_period_end = end || ''
}

async function submit() {
  saving.value = true
  try {
    const response = await createExtraOff(form)
    form.source_period_start = ''
    form.source_period_end = ''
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
  if (!window.confirm('Batalkan pengajuan Extra Off ini?')) return
  try {
    const response = await deleteExtraOff(id)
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
