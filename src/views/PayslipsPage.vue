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
            <span>Informasi Karyawan</span>
            <h1>Slip Gaji</h1>
          </div>
        </header>

        <section class="hero-card payslip-hero">
          <div class="hero-top-row">
            <span class="hero-eyebrow">Arsip Payroll Resmi</span>
            <span class="lock-pill" :class="isUnlocked ? 'unlocked' : 'locked'">
              <ion-icon :icon="isUnlocked ? lockOpenOutline : lockClosedOutline" />
              {{ isUnlocked ? `Terbuka · ${remainingLabel}` : 'Terkunci' }}
            </span>
          </div>
          <h2>{{ data?.employee.name || 'Riwayat & Slip Gaji' }}</h2>
          <p>
            Nominal dilindungi verifikasi 2FA (password akun &amp; OTP) serta enkripsi PDF. Sesi akses terkunci otomatis setelah 10 menit.
          </p>

          <div class="hero-actions">
            <button
              v-if="!isUnlocked"
              type="button"
              class="primary-action"
              @click="openVerifyModal(null)"
            >
              <ion-icon :icon="shieldCheckmarkOutline" />
              Verifikasi &amp; Buka Nominal
            </button>
            <template v-else>
              <button type="button" class="secondary-action" @click="showAmounts = !showAmounts">
                <ion-icon :icon="showAmounts ? eyeOffOutline : eyeOutline" />
                {{ showAmounts ? 'Sembunyikan' : 'Tampilkan Nominal' }}
              </button>
              <button type="button" class="warn-action" @click="lockSession">
                <ion-icon :icon="lockClosedOutline" />
                Kunci
              </button>
            </template>
          </div>

          <p v-if="isUnlocked && data?.employee.pdf_password_hint" class="pdf-hint-pill">
            {{ data.employee.pdf_password_hint }}
          </p>
        </section>

        <section v-if="isUnlocked && data?.trend?.length" class="form-card trend-card">
          <div class="section-heading">
            <div>
              <h2>Tren Take Home Pay</h2>
              <p>{{ showAmounts ? '12 periode terakhir' : 'Aktifkan "Tampilkan Nominal" untuk melihat angka' }}</p>
            </div>
          </div>
          <div class="trend-scroller">
            <article v-for="point in data.trend" :key="point.id" class="trend-item">
              <span class="trend-period">{{ point.period_label }}</span>
              <div class="trend-bar-track">
                <div
                  class="trend-bar-fill"
                  :style="{
                    height: `${Math.max(16, Math.round((Number(point.total_dibayarkan || 0) / maxTrendValue) * 100))}%`,
                  }"
                />
              </div>
              <strong class="trend-value">{{ formatCurrency(point.total_dibayarkan) }}</strong>
            </article>
          </div>
        </section>

        <section class="form-card filter-card">
          <div class="filter-row">
            <div>
              <h2>Arsip Slip Gaji</h2>
              <p class="filter-caption">{{ data?.payslips.length || 0 }} periode tersedia</p>
            </div>
            <select v-model="selectedYear" aria-label="Filter tahun slip gaji" @change="() => loadPayslips()">
              <option value="">Semua Tahun</option>
              <option v-for="year in data?.available_years || []" :key="year" :value="String(year)">
                {{ year }}
              </option>
            </select>
          </div>
        </section>

        <div v-if="loading" class="empty-card">Memuat riwayat slip gaji...</div>

        <section v-else class="history-section">
          <article v-for="item in data?.payslips || []" :key="item.id" class="history-card payslip-card">
            <div class="history-top">
              <div>
                <strong>{{ item.period_label }}</strong>
                <p class="period-range">
                  {{ requestDate(item.periode_start) }} – {{ requestDate(item.periode_end) }} · Hadir {{ item.hadir }}/{{ item.hari_kerja }} hari
                </p>
              </div>
              <span class="status-pill status-approved">Dirilis</span>
            </div>

            <div class="pay-summary-row">
              <div>
                <span class="pay-label">Take Home Pay</span>
                <strong class="pay-amount">{{ formatCurrency(item.total_dibayarkan) }}</strong>
              </div>
              <span v-if="item.inquiries_count > 0" class="inquiry-badge">
                {{ item.inquiries_count }} Tanya HR
              </span>
            </div>

            <div class="payslip-card-actions">
              <button type="button" class="btn-detail" @click="openDetail(item.id)">
                <ion-icon :icon="documentTextOutline" />
                Rincian
              </button>
              <button
                type="button"
                class="btn-pdf"
                :disabled="downloadingId === item.id"
                @click="handleDownloadPdf(item.id)"
              >
                <ion-icon :icon="downloadOutline" />
                {{ downloadingId === item.id ? 'Mengunduh...' : 'Unduh PDF' }}
              </button>
            </div>
          </article>

          <div v-if="!data?.payslips?.length" class="empty-card">
            Belum ada slip gaji yang dirilis HR untuk filter ini.
          </div>
        </section>
      </main>

      <!-- 2FA Verification Modal -->
      <ion-modal :is-open="verifyModal.open" class="sheet-modal" @didDismiss="verifyModal.open = false">
        <section class="modal-shell">
          <header class="modal-head">
            <div>
              <span>Verifikasi Keamanan · Langkah {{ verifyModal.step }}/2</span>
              <h2>Buka Akses Slip Gaji</h2>
            </div>
            <button type="button" aria-label="Tutup" @click="verifyModal.open = false">
              <ion-icon :icon="closeOutline" />
            </button>
          </header>

          <form v-if="verifyModal.step === 1" class="request-form" @submit.prevent="submitVerify">
            <p class="modal-desc">
              Masukkan password akun HRIS Anda untuk menerima kode OTP 6 digit via WhatsApp / Email.
            </p>
            <label>
              <span>Password Akun</span>
              <input
                v-model="verifyModal.password"
                type="password"
                autocomplete="current-password"
                placeholder="Masukkan password Anda"
                required
              />
            </label>
            <ion-button type="submit" expand="block" :disabled="verifyModal.submitting">
              {{ verifyModal.submitting ? 'Mengirim OTP...' : 'Lanjut & Kirim OTP' }}
            </ion-button>
          </form>

          <form v-else class="request-form" @submit.prevent="submitVerifyOtp">
            <div class="info-note">
              OTP dikirim ke <strong>{{ verifyModal.channel === 'whatsapp' ? 'WhatsApp' : 'Email' }}</strong>
              ({{ verifyModal.maskedDestination || '-' }}) · Berlaku 5 menit.
            </div>
            <label>
              <span>Kode OTP (6 Digit)</span>
              <input
                v-model="verifyModal.otp"
                type="text"
                inputmode="numeric"
                maxlength="6"
                autocomplete="one-time-code"
                placeholder="123456"
                class="otp-input"
                required
              />
            </label>
            <div class="modal-btn-row">
              <button type="button" class="btn-detail" @click="backToPasswordStep">Kembali</button>
              <ion-button type="submit" :disabled="verifyModal.submitting">
                {{ verifyModal.submitting ? 'Memverifikasi...' : 'Verifikasi & Buka' }}
              </ion-button>
            </div>
          </form>
        </section>
      </ion-modal>

      <!-- Detail Modal -->
      <ion-modal :is-open="detailModal.open" class="detail-modal" @didDismiss="detailModal.open = false">
        <section class="modal-shell detail-shell">
          <header class="modal-head">
            <div>
              <span>Rincian Slip Gaji</span>
              <h2>{{ detailModal.data?.period_label || 'Memuat...' }}</h2>
              <p v-if="detailModal.data" class="modal-sub">
                {{ requestDate(detailModal.data.periode_start) }} – {{ requestDate(detailModal.data.periode_end) }}
              </p>
            </div>
            <button type="button" aria-label="Tutup rincian" @click="detailModal.open = false">
              <ion-icon :icon="closeOutline" />
            </button>
          </header>

          <div v-if="detailModal.loading" class="empty-card">Memuat rincian slip gaji...</div>

          <div v-else-if="detailModal.data" class="detail-body">
            <div class="totals-grid">
              <article class="total-box total-thp">
                <span>Take Home Pay</span>
                <strong>{{ formatCurrency(detailModal.data.totals.total_dibayarkan) }}</strong>
              </article>
              <article class="total-box">
                <span>Total Pendapatan</span>
                <strong class="text-green">{{ formatCurrency(detailModal.data.totals.total_pendapatan) }}</strong>
              </article>
              <article class="total-box">
                <span>Total Potongan</span>
                <strong class="text-red">{{ formatCurrency(detailModal.data.totals.total_potongan) }}</strong>
              </article>
            </div>

            <button
              type="button"
              class="btn-pdf full-btn"
              :disabled="downloadingId === detailModal.data.id"
              @click="handleDownloadPdf(detailModal.data.id)"
            >
              <ion-icon :icon="downloadOutline" />
              {{ downloadingId === detailModal.data.id ? 'Mengunduh PDF...' : 'Unduh PDF Terenkripsi' }}
            </button>

            <section class="component-box">
              <h3>Komponen Pendapatan</h3>
              <div v-if="detailModal.data.earnings?.length" class="component-list">
                <div v-for="(item, idx) in detailModal.data.earnings" :key="idx" class="component-row">
                  <span>{{ item.name }}</span>
                  <strong>{{ formatCurrency(item.amount) }}</strong>
                </div>
              </div>
              <p v-else class="empty-text">Tidak ada rincian pendapatan.</p>
            </section>

            <section class="component-box">
              <h3>Komponen Potongan</h3>
              <div v-if="detailModal.data.deductions?.length" class="component-list">
                <div v-for="(item, idx) in detailModal.data.deductions" :key="idx" class="component-row">
                  <span>{{ item.name }}</span>
                  <strong class="text-red">{{ formatCurrency(item.amount) }}</strong>
                </div>
              </div>
              <p v-else class="empty-text">Tidak ada potongan pada periode ini.</p>
            </section>

            <section class="component-box">
              <h3>Ringkasan Kehadiran</h3>
              <div class="attendance-grid">
                <div><span>Hari Kerja</span><strong>{{ detailModal.data.attendance.hari_kerja }}</strong></div>
                <div><span>Hadir</span><strong class="text-green">{{ detailModal.data.attendance.hadir }}</strong></div>
                <div><span>Cuti</span><strong>{{ detailModal.data.attendance.cuti_tahunan }}</strong></div>
                <div><span>Izin</span><strong>{{ detailModal.data.attendance.izin }}</strong></div>
                <div>
                  <span>Sakit</span>
                  <strong>
                    {{ detailModal.data.attendance.sakit_surat + detailModal.data.attendance.sakit_tanpa_surat }}
                  </strong>
                </div>
                <div><span>Alpha</span><strong class="text-red">{{ detailModal.data.attendance.tanpa_keterangan }}</strong></div>
              </div>
            </section>

            <section class="component-box">
              <h3>Tanya / Pengecekan ke HR</h3>
              <p class="modal-desc">Menemukan selisih lembur, potongan, atau komponen lain? Kirim pertanyaan ke HR.</p>
              <form class="request-form" @submit.prevent="submitInquiry">
                <label>
                  <span>Kategori</span>
                  <select v-model="inquiryForm.category">
                    <option v-for="cat in inquiryCategories" :key="cat.value" :value="cat.value">
                      {{ cat.label }}
                    </option>
                  </select>
                </label>
                <label>
                  <span>Detail Pertanyaan</span>
                  <textarea
                    v-model="inquiryForm.message"
                    rows="3"
                    placeholder="Jelaskan detail pertanyaan minimal 10 karakter..."
                    required
                  />
                </label>
                <ion-button type="submit" expand="block" :disabled="inquiryForm.submitting">
                  {{ inquiryForm.submitting ? 'Mengirim...' : 'Kirim ke HR' }}
                </ion-button>
              </form>

              <div v-if="detailModal.data.inquiries?.length" class="inquiry-list">
                <h4>Riwayat Pertanyaan Anda</h4>
                <article v-for="inq in detailModal.data.inquiries" :key="inq.id" class="inquiry-item">
                  <div class="inquiry-top">
                    <span class="inquiry-cat">{{ inquiryCategoryLabel(inq.category) }}</span>
                    <span class="status-pill" :class="inq.status === 'resolved' ? 'status-approved' : 'status-pending'">
                      {{ inq.status === 'resolved' ? 'Selesai' : 'Menunggu HR' }}
                    </span>
                  </div>
                  <p>{{ inq.message }}</p>
                  <p v-if="inq.hr_response" class="hr-reply"><strong>Balasan HR:</strong> {{ inq.hr_response }}</p>
                </article>
              </div>
            </section>
          </div>
        </section>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonModal, IonPage, IonRefresher, IonRefresherContent } from '@ionic/vue'
import type { RefresherCustomEvent } from '@ionic/vue'
import {
  arrowBackOutline,
  closeOutline,
  documentTextOutline,
  downloadOutline,
  eyeOffOutline,
  eyeOutline,
  lockClosedOutline,
  lockOpenOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { apiErrorMessage, isApiRequestError } from '@/services/api'
import {
  createStaffPayslipInquiry,
  downloadStaffPayslipPdf,
  getStaffPayslipDetail,
  getStaffPayslips,
  lockStaffPayslipAccess,
  verifyStaffPayslipAccess,
  verifyStaffPayslipOtp,
  type StaffPayslipDetail,
  type StaffPayslipsResponse,
} from '@/services/payslip'
import { setSecureScreen } from '@/services/secureScreen'
import { requestDate } from '@/utils/requestFormatters'

const router = useRouter()
const loading = ref(true)
const data = ref<StaffPayslipsResponse | null>(null)
const selectedYear = ref('')
const downloadingId = ref<number | null>(null)

// Kept strictly in memory for security
const unlockToken = ref('')
const unlockExpiresAt = ref<number | null>(null)
const remainingSeconds = ref(0)
const showAmounts = ref(false)
let countdownTimer: number | null = null

const verifyModal = reactive({
  open: false,
  step: 1 as 1 | 2,
  password: '',
  otp: '',
  challengeToken: '',
  channel: '',
  maskedDestination: '',
  submitting: false,
  pendingPayrollId: null as number | null,
})

const detailModal = reactive({
  open: false,
  loading: false,
  data: null as StaffPayslipDetail | null,
})

const inquiryForm = reactive({
  category: 'general',
  message: '',
  submitting: false,
})

const inquiryCategories = [
  { value: 'general', label: 'Pertanyaan Umum' },
  { value: 'overtime', label: 'Selisih Lembur' },
  { value: 'attendance', label: 'Data Kehadiran / Absensi' },
  { value: 'allowance', label: 'Tunjangan' },
  { value: 'deduction', label: 'Potongan / BPJS / Pajak' },
]

const isUnlocked = computed(() => Boolean(unlockToken.value && remainingSeconds.value > 0))

const remainingLabel = computed(() => {
  const mins = Math.floor(remainingSeconds.value / 60)
  const secs = remainingSeconds.value % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
})

const maxTrendValue = computed(() => {
  const list = data.value?.trend || []
  return Math.max(1, ...list.map((item) => Number(item.total_dibayarkan || 0)))
})

function inquiryCategoryLabel(value: string) {
  return inquiryCategories.find((item) => item.value === value)?.label || value
}

function formatCurrency(value: number | null | undefined) {
  if (!isUnlocked.value || !showAmounts.value || value === null || value === undefined) {
    return 'Rp •••••••'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))
}

function stopCountdown() {
  if (countdownTimer) {
    window.clearInterval(countdownTimer)
    countdownTimer = null
  }
}

function startCountdown(expiresAtIso: string) {
  stopCountdown()
  unlockExpiresAt.value = new Date(expiresAtIso).getTime()

  const tick = () => {
    const diff = Math.max(0, Math.floor(((unlockExpiresAt.value || 0) - Date.now()) / 1000))
    remainingSeconds.value = diff
    if (diff <= 0) {
      void handleAutoExpired()
    }
  }

  tick()
  countdownTimer = window.setInterval(tick, 1000)
}

async function handleAutoExpired() {
  stopCountdown()
  unlockToken.value = ''
  unlockExpiresAt.value = null
  remainingSeconds.value = 0
  showAmounts.value = false
  detailModal.open = false
  detailModal.data = null
  await loadPayslips()
}

async function loadPayslips() {
  loading.value = true
  try {
    const response = await getStaffPayslips(selectedYear.value || undefined, unlockToken.value || undefined)
    data.value = response
    if (!response.is_unlocked && unlockToken.value) {
      await handleAutoExpired()
    }
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Memuat Slip Gaji',
      message: apiErrorMessage(error, 'Riwayat slip gaji tidak dapat dimuat.'),
      type: 'danger',
    })
  } finally {
    loading.value = false
  }
}

function openVerifyModal(payrollId: number | null = null) {
  verifyModal.step = 1
  verifyModal.password = ''
  verifyModal.otp = ''
  verifyModal.challengeToken = ''
  verifyModal.channel = ''
  verifyModal.maskedDestination = ''
  verifyModal.pendingPayrollId = payrollId
  verifyModal.open = true
}

function backToPasswordStep() {
  verifyModal.step = 1
  verifyModal.otp = ''
  verifyModal.challengeToken = ''
}

async function finishUnlock(res: { unlock_token?: string; expires_at?: string; message?: string }) {
  if (!res.unlock_token || !res.expires_at) {
    return
  }

  unlockToken.value = res.unlock_token
  showAmounts.value = true
  startCountdown(res.expires_at)
  verifyModal.open = false
  verifyModal.step = 1
  verifyModal.password = ''
  verifyModal.otp = ''
  verifyModal.challengeToken = ''

  await loadPayslips()

  if (verifyModal.pendingPayrollId) {
    const targetId = verifyModal.pendingPayrollId
    verifyModal.pendingPayrollId = null
    await openDetail(targetId)
  } else {
    await showAppAlert({
      header: 'Akses Terbuka',
      message: res.message || 'Verifikasi 2FA berhasil. Sesi akses slip gaji aktif selama 10 menit.',
      type: 'success',
    })
  }
}

async function submitVerify() {
  if (!verifyModal.password) {
    await showAppAlert({ header: 'Password Kosong', message: 'Masukkan password akun Anda terlebih dahulu.', type: 'warning' })
    return
  }

  verifyModal.submitting = true
  try {
    const res = await verifyStaffPayslipAccess(verifyModal.password)
    if (res.requires_otp) {
      verifyModal.challengeToken = res.challenge_token || ''
      verifyModal.channel = res.channel || 'whatsapp'
      verifyModal.maskedDestination = res.masked_destination || ''
      verifyModal.otp = ''
      verifyModal.step = 2
      return
    }
    await finishUnlock(res)
  } catch (error) {
    await showAppAlert({
      header: 'Verifikasi Gagal',
      message: apiErrorMessage(error, 'Verifikasi password gagal.'),
      type: 'danger',
    })
  } finally {
    verifyModal.submitting = false
  }
}

async function submitVerifyOtp() {
  const cleanOtp = verifyModal.otp.replace(/\D/g, '')
  if (cleanOtp.length !== 6) {
    await showAppAlert({
      header: 'OTP Tidak Valid',
      message: 'Masukkan 6 digit kode OTP yang dikirim ke WhatsApp / Email Anda.',
      type: 'warning',
    })
    return
  }

  verifyModal.submitting = true
  try {
    const res = await verifyStaffPayslipOtp(verifyModal.challengeToken, cleanOtp)
    await finishUnlock(res)
  } catch (error) {
    await showAppAlert({
      header: 'OTP Salah',
      message: apiErrorMessage(error, 'Kode OTP tidak valid atau sudah kedaluwarsa.'),
      type: 'danger',
    })
  } finally {
    verifyModal.submitting = false
  }
}

async function lockSession() {
  const token = unlockToken.value
  stopCountdown()
  unlockToken.value = ''
  unlockExpiresAt.value = null
  remainingSeconds.value = 0
  showAmounts.value = false
  detailModal.open = false
  detailModal.data = null

  try {
    if (token) {
      await lockStaffPayslipAccess(token)
    }
  } catch {
    // Ignore revoke error; local memory state is cleared
  }

  await loadPayslips()
}

async function openDetail(payrollId: number) {
  if (!isUnlocked.value) {
    openVerifyModal(payrollId)
    return
  }

  detailModal.open = true
  detailModal.loading = true
  detailModal.data = null
  inquiryForm.category = 'general'
  inquiryForm.message = ''

  try {
    detailModal.data = await getStaffPayslipDetail(payrollId, unlockToken.value)
  } catch (error) {
    detailModal.open = false
    if (isApiRequestError(error) && error.status === 403) {
      openVerifyModal(payrollId)
    } else {
      await showAppAlert({
        header: 'Gagal Memuat Rincian',
        message: apiErrorMessage(error, 'Detail slip gaji tidak dapat dimuat.'),
        type: 'danger',
      })
    }
  } finally {
    detailModal.loading = false
  }
}

async function handleDownloadPdf(payrollId: number) {
  if (!isUnlocked.value) {
    openVerifyModal(payrollId)
    return
  }

  downloadingId.value = payrollId
  try {
    const res = await downloadStaffPayslipPdf(payrollId, unlockToken.value)
    const binary = atob(res.content_base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    const blob = new Blob([bytes], { type: res.mime_type || 'application/pdf' })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = res.filename || 'Slip_Gaji.pdf'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 5000)

    await showAppAlert({
      header: 'PDF Siap',
      message: `Slip gaji ${res.filename} berhasil diunduh. ${res.pdf_password_hint || ''}`.trim(),
      type: 'success',
    })
  } catch (error) {
    if (isApiRequestError(error) && error.status === 403) {
      openVerifyModal(payrollId)
    } else {
      await showAppAlert({
        header: 'Unduh PDF Gagal',
        message: apiErrorMessage(error, 'Gagal mengunduh PDF slip gaji.'),
        type: 'danger',
      })
    }
  } finally {
    downloadingId.value = null
  }
}

async function submitInquiry() {
  if (!detailModal.data?.id) return
  if (inquiryForm.message.trim().length < 10) {
    await showAppAlert({
      header: 'Detail Terlalu Singkat',
      message: 'Tuliskan detail pertanyaan minimal 10 karakter.',
      type: 'warning',
    })
    return
  }

  inquiryForm.submitting = true
  try {
    const res = await createStaffPayslipInquiry(detailModal.data.id, {
      category: inquiryForm.category,
      message: inquiryForm.message.trim(),
    })
    detailModal.data.inquiries = [res.data, ...(detailModal.data.inquiries || [])]
    inquiryForm.message = ''
    await showAppAlert({
      header: 'Pertanyaan Terkirim',
      message: res.message || 'Pertanyaan berhasil dikirim ke HR.',
      type: 'success',
    })
    await loadPayslips()
  } catch (error) {
    await showAppAlert({
      header: 'Gagal Mengirim',
      message: apiErrorMessage(error, 'Gagal mengirim pertanyaan ke HR.'),
      type: 'danger',
    })
  } finally {
    inquiryForm.submitting = false
  }
}

async function refresh(event: RefresherCustomEvent) {
  await loadPayslips()
  event.target.complete()
}

onMounted(() => {
  void setSecureScreen(true)
  void loadPayslips()
})

onBeforeUnmount(() => {
  stopCountdown()
  unlockToken.value = ''
  void setSecureScreen(false)
})
</script>

<style scoped src="./request-page.css"></style>
<style scoped>
.hero-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.lock-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.lock-pill.locked {
  background: var(--hris-status-warning-bg);
  color: var(--hris-status-warning-text);
}

.lock-pill.unlocked {
  background: var(--hris-status-success-bg);
  color: var(--hris-status-success-text);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.primary-action,
.secondary-action,
.warn-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  border: 0;
  border-radius: 8px;
  padding: 8px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.primary-action {
  background: var(--hris-primary-button-bg);
  color: #FFFFFF;
}

.secondary-action {
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-dark);
}

.warn-action {
  background: var(--hris-status-warning-bg);
  color: var(--hris-status-warning-text);
}

.pdf-hint-pill {
  margin-top: 10px !important;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text) !important;
  font-size: 12px !important;
  font-weight: 600;
}

.section-heading p,
.filter-caption {
  margin: 3px 0 0;
  color: var(--hris-text-secondary);
  font-size: 11px;
}

.trend-scroller {
  display: flex;
  gap: 9px;
  margin-top: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.trend-item {
  flex: 0 0 84px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 9px 8px;
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  background: var(--hris-soft-surface);
}

.trend-period {
  color: var(--hris-text-secondary);
  font-size: 10px;
  font-weight: 700;
}

.trend-bar-track {
  height: 46px;
  margin: 8px 0;
  display: flex;
  align-items: flex-end;
}

.trend-bar-fill {
  width: 100%;
  border-radius: 6px 6px 2px 2px;
  background: var(--ion-color-primary);
}

.trend-value {
  color: var(--hris-text-dark);
  font-size: 10px;
  font-weight: 800;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.filter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.filter-row h2 {
  margin: 0;
}

.filter-row select {
  border: 1px solid var(--hris-input-border);
  border-radius: 10px;
  background: var(--hris-input-bg);
  padding: 8px 10px;
  color: var(--hris-text-dark);
  font-size: 12px;
  font-weight: 700;
}

.payslip-card .period-range {
  margin-top: 3px;
}

.pay-summary-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin-top: 11px;
  padding-top: 10px;
  border-top: 1px solid var(--hris-border);
}

.pay-label {
  display: block;
  color: var(--hris-text-secondary);
  font-size: 10px;
  font-weight: 700;
}

.pay-amount {
  display: block;
  margin-top: 2px;
  color: var(--hris-text-light);
  font-size: 16px;
  font-weight: 900;
}

.inquiry-badge {
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.14);
  color: var(--ion-color-primary);
  font-size: 10px;
  font-weight: 800;
}

.payslip-card-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 11px;
}

.btn-detail,
.btn-pdf {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 10px;
  padding: 9px 10px;
  font-size: 12px;
  font-weight: 800;
}

.btn-detail {
  border: 1px solid var(--hris-border);
  background: var(--hris-soft-surface);
  color: var(--hris-text-dark);
}

.btn-pdf {
  border: 0;
  background: rgba(59, 130, 246, 0.16);
  color: var(--ion-color-primary);
}

.btn-pdf:disabled {
  opacity: 0.65;
}

.full-btn {
  width: 100%;
  padding: 11px;
}

.sheet-modal::part(content),
.detail-modal::part(content) {
  --background: var(--hris-bg);
}

.modal-shell {
  min-height: 100%;
  background: var(--hris-bg);
  padding: max(18px, env(safe-area-inset-top)) 16px 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.modal-head span {
  color: var(--ion-color-primary);
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.7px;
}

.modal-head h2 {
  margin: 4px 0 0;
  color: var(--hris-text-light);
  font-size: 19px;
  font-weight: 900;
}

.modal-sub {
  margin: 4px 0 0;
  color: var(--hris-text-secondary);
  font-size: 12px;
}

.modal-head button {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-card-bg);
  color: var(--hris-text-dark);
  font-size: 19px;
  flex-shrink: 0;
}

.modal-desc {
  margin: 0;
  color: var(--hris-text-secondary);
  font-size: 12px;
  line-height: 1.5;
}

.otp-input {
  text-align: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 18px !important;
  letter-spacing: 6px;
  font-weight: 800;
}

.modal-btn-row {
  display: grid;
  grid-template-columns: 1fr 1.6fr;
  gap: 8px;
  align-items: center;
}

.detail-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.totals-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.total-box {
  border: 1px solid var(--hris-border);
  border-radius: 13px;
  background: var(--hris-card-bg);
  padding: 11px 12px;
}

.total-thp {
  grid-column: 1 / -1;
  background: var(--hris-primary-soft);
  border-color: var(--hris-primary-soft-border);
}

.total-box span {
  display: block;
  color: var(--hris-text-muted);
  font-size: 12px;
  font-weight: 500;
}

.total-box strong {
  display: block;
  margin-top: 4px;
  color: var(--hris-text-dark);
  font-size: 16px;
  font-weight: 700;
}

.total-thp strong {
  font-size: 20px;
  color: var(--hris-primary-text);
}

.text-green {
  color: var(--hris-status-success-text) !important;
}

.text-red {
  color: var(--hris-status-danger-text) !important;
}

.component-box {
  border: 1px solid var(--hris-border);
  border-radius: 14px;
  background: var(--hris-card-bg);
  padding: 13px;
}

.component-box h3 {
  margin: 0 0 10px;
  color: var(--hris-text-light);
  font-size: 14px;
  font-weight: 900;
}

.component-list {
  display: grid;
  gap: 8px;
}

.component-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--hris-border);
  font-size: 12px;
}

.component-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.component-row span {
  color: var(--hris-text-secondary);
}

.component-row strong {
  color: var(--hris-text-dark);
  font-weight: 800;
  white-space: nowrap;
}

.empty-text {
  margin: 0;
  color: var(--hris-text-secondary);
  font-size: 12px;
}

.attendance-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.attendance-grid > div {
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-soft-surface);
  padding: 8px 9px;
}

.attendance-grid span {
  display: block;
  color: var(--hris-text-secondary);
  font-size: 10px;
  font-weight: 700;
}

.attendance-grid strong {
  display: block;
  margin-top: 3px;
  color: var(--hris-text-light);
  font-size: 15px;
  font-weight: 900;
}

.inquiry-list {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--hris-border);
  display: grid;
  gap: 8px;
}

.inquiry-list h4 {
  margin: 0;
  color: var(--hris-text-secondary);
  font-size: 11px;
  font-weight: 800;
}

.inquiry-item {
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-soft-surface);
  padding: 10px;
  font-size: 12px;
}

.inquiry-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.inquiry-cat {
  color: var(--ion-color-primary);
  font-size: 11px;
  font-weight: 800;
}

.inquiry-item p {
  margin: 6px 0 0;
  color: var(--hris-text-dark);
  line-height: 1.45;
}

.hr-reply {
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--hris-card-bg);
  color: var(--hris-text-secondary) !important;
}
</style>
