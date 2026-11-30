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
            <h1>Izin & Sakit</h1>
          </div>
        </header>

        <button type="button" class="primary-cta-btn" @click="formModalOpen = true">
          <ion-icon :icon="addOutline" />
          <span>Ajukan Izin / Sakit</span>
        </button>

        <section class="history-section">
          <h2>Riwayat Pengajuan</h2>
          <div v-if="loading" class="empty-card">Memuat riwayat...</div>
          <div v-else-if="!requests.length" class="empty-card">Belum ada pengajuan izin atau sakit.</div>
          <div v-else class="grouped-list">
            <article v-for="item in requests" :key="item.id" class="grouped-list-item">
              <div class="history-top">
                <strong>{{ item.type === 'sakit' ? 'Sakit' : 'Izin' }}</strong>
                <span class="status-pill" :class="requestStatusClass(item.status)">
                  {{ requestStatusLabel(item.status) }}
                </span>
              </div>
              <p>{{ permissionDateLabel(item) }}</p>
              <a v-if="item.document_url" :href="item.document_url" target="_blank" rel="noopener">Lihat surat sakit</a>
              <small v-else>{{ item.reason || '-' }}</small>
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
            <h1 class="android-topbar-title">Ajukan Izin / Sakit</h1>
          </header>

          <div class="form-sheet-body">
            <section class="form-card">
              <form class="request-form" @submit.prevent="submit">
                <div class="segmented-control" role="tablist" aria-label="Jenis pengajuan">
                  <button
                    type="button"
                    :class="{ active: form.type === 'izin' }"
                    @click="form.type = 'izin'"
                  >
                    Izin
                  </button>
                  <button
                    type="button"
                    :class="{ active: form.type === 'sakit' }"
                    @click="form.type = 'sakit'"
                  >
                    Sakit
                  </button>
                </div>

                <div class="field-grid">
                  <label>
                    <span>Dari Tanggal</span>
                    <input v-model="form.start_date" type="date" :min="form.type === 'izin' ? todayDate : undefined" required />
                  </label>
                  <label>
                    <span>Sampai Tanggal</span>
                    <input v-model="form.end_date" type="date" :min="form.start_date || (form.type === 'izin' ? todayDate : undefined)" required />
                  </label>
                </div>

                <label v-if="form.type === 'izin'">
                  <span>Alasan</span>
                  <textarea v-model="form.reason" rows="3" placeholder="Tuliskan alasan izin" required />
                </label>

                <div v-else class="document-box">
                  <span>Surat Sakit (Wajib)</span>
                  <p>Unggah file PDF/gambar atau potret langsung surat dokter Anda.</p>
                  <input ref="uploadInput" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/*" class="hidden-input" @change="selectDocument" />
                  <input ref="cameraInput" type="file" accept="image/*" capture="environment" class="hidden-input" @change="selectDocument" />
                  <div class="document-actions">
                    <button type="button" @click="uploadInput?.click()">
                      <ion-icon :icon="cloudUploadOutline" />
                      Upload File
                    </button>
                    <button type="button" @click="cameraInput?.click()">
                      <ion-icon :icon="cameraOutline" />
                      Buka Kamera
                    </button>
                  </div>
                  <small v-if="form.document">{{ form.document.name }}</small>
                </div>

                <ion-button type="submit" expand="block" :disabled="saving">
                  {{ saving ? 'Mengirim...' : 'Kirim Pengajuan' }}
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
import { addOutline, arrowBackOutline, cameraOutline, cloudUploadOutline } from 'ionicons/icons'
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage } from '@/services/api'
import { createPermission, deletePermission, getPermissions, type PermissionRequestItem } from '@/services/requests'
import { requestDate, requestStatusClass, requestStatusLabel } from '@/utils/requestFormatters'

const router = useRouter()
const route = useRoute()
const requests = ref<PermissionRequestItem[]>([])
const form = reactive<{ type: 'izin' | 'sakit'; start_date: string; end_date: string; reason: string; document: File | null }>({
  type: 'izin',
  start_date: '',
  end_date: '',
  reason: '',
  document: null,
})
const uploadInput = ref<HTMLInputElement | null>(null)
const cameraInput = ref<HTMLInputElement | null>(null)
const loading = ref(true)
const saving = ref(false)
const formModalOpen = ref(false)
const todayDate = new Date().toISOString().slice(0, 10)

async function load(force = false) {
  loading.value = true
  try {
    requests.value = (await getPermissions({ force })).requests
  } catch (error) {
    await showAppAlert({ header: 'Gagal Memuat Pengajuan', message: apiErrorMessage(error), type: 'danger' })
  } finally {
    loading.value = false
  }
}

function selectDocument(event: Event) {
  form.document = (event.target as HTMLInputElement).files?.[0] || null
}

async function submit() {
  if (form.type === 'sakit' && !form.document) {
    await showAppAlert({ header: 'Surat Sakit Diperlukan', message: 'Upload file atau ambil foto surat sakit terlebih dahulu.', type: 'warning' })
    return
  }
  const payload = new FormData()
  payload.append('type', form.type)
  payload.append('start_date', form.start_date)
  payload.append('end_date', form.end_date || form.start_date)
  payload.append('reason', form.reason)
  if (form.document) payload.append('document', form.document)
  saving.value = true
  try {
    const response = await createPermission(payload)
    form.start_date = ''
    form.end_date = ''
    form.reason = ''
    form.document = null
    if (uploadInput.value) uploadInput.value.value = ''
    if (cameraInput.value) cameraInput.value.value = ''
    formModalOpen.value = false
    await load(true)
    await showAppAlert({ header: 'Pengajuan Terkirim', message: response.message, type: 'success' })
  } catch (error) {
    await showAppAlert({ header: 'Pengajuan Gagal', message: apiErrorMessage(error), type: 'danger' })
  } finally {
    saving.value = false
  }
}

function permissionDateLabel(item: PermissionRequestItem) {
  const startValue = item.start_date || item.date
  const endValue = item.end_date || item.date
  const start = requestDate(startValue)
  const end = requestDate(endValue)

  return endValue && endValue !== startValue ? `${start} - ${end}` : start
}

async function remove(id: number) {
  if (!window.confirm('Batalkan pengajuan ini?')) return
  try {
    const response = await deletePermission(id)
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

watch(
  () => route.query.type,
  (type) => {
    if (type === 'sakit' || type === 'izin') {
      form.type = type
    }
  },
  { immediate: true },
)

onMounted(load)
</script>

<style scoped src="./request-page.css"></style>
