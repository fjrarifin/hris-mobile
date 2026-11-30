<template>
  <ion-page>
    <ion-content fullscreen class="profile-page">
      <ion-refresher slot="fixed" @ionRefresh="refreshProfile">
        <ion-refresher-content />
      </ion-refresher>

      <header class="android-topbar">
        <button
          v-if="!canEditProfile"
          type="button"
          class="android-topbar-back"
          aria-label="Kembali"
          @click="router.back()"
        >
          <ion-icon :icon="arrowBackOutline" />
        </button>
        <h1 class="android-topbar-title">{{ canEditProfile ? 'Profil' : 'Detail Karyawan' }}</h1>
        <button
          v-if="canEditProfile"
          type="button"
          class="topbar-action-btn"
          aria-label="Tampilkan QR akses gate"
          @click="openQrReasonModal"
        >
          <ion-icon :icon="qrCodeOutline" />
        </button>
      </header>

      <main class="profile-shell">
        <p v-if="errorMessage" class="error-banner">{{ errorMessage }}</p>

        <input
          ref="photoInput"
          class="hidden-input"
          type="file"
          accept="image/png,image/jpeg"
          @change="choosePhoto"
        />

        <!-- Skeleton -->
        <div v-if="loading" class="skeleton-wrap">
          <div class="skeleton-identity"></div>
          <div class="skeleton-row" v-for="n in 4" :key="n"></div>
        </div>

        <template v-else>
          <!-- Compact Horizontal Identity Card -->
          <section class="identity-card">
            <div class="avatar-wrap">
              <ion-avatar class="profile-avatar">
                <SecureImage v-if="photoUrl" :src="photoUrl" alt="Foto profil" />
                <span v-else>{{ initials }}</span>
              </ion-avatar>
              <button
                v-if="canEditProfile && !photoLocked"
                type="button"
                class="avatar-edit-btn"
                aria-label="Ganti foto profil"
                :disabled="uploadingPhoto"
                @click="openPhotoPicker"
              >
                <ion-icon :icon="cameraOutline" />
              </button>
            </div>

            <div class="identity-copy">
              <h2>{{ profileName }}</h2>
              <p class="identity-role">{{ positionLabel }} · {{ departmentLabel }}</p>
              <div class="identity-meta">
                <span>{{ employee?.nik || username }}</span>
                <span>·</span>
                <span>{{ employee?.unit || '-' }}</span>
              </div>
            </div>
          </section>

          <!-- Own Profile: Compact Android Menu Sections (No Endless Scroll) -->
          <template v-if="canEditProfile">
            <section class="menu-section">
              <h3 class="menu-section-title">Informasi Karyawan</h3>
              <div class="menu-group">
                <button type="button" class="menu-row" @click="openInfoSheet('work')">
                  <span class="menu-icon">
                    <ion-icon :icon="briefcaseOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Informasi Kerja</strong>
                    <small>Bergabung {{ joinDateLabel }} · {{ departmentLabel }}</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>

                <button type="button" class="menu-row" @click="openInfoSheet('personal')">
                  <span class="menu-icon">
                    <ion-icon :icon="personOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Kontak & Pribadi</strong>
                    <small>Email, nomor HP, alamat, dan identitas</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>

                <button type="button" class="menu-row" @click="openInfoSheet('payroll')">
                  <span class="menu-icon">
                    <ion-icon :icon="walletOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Keluarga & Payroll</strong>
                    <small>Status keluarga, rekening, dan BPJS</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>

                <button type="button" class="menu-row" @click="openQrHistorySheet">
                  <span class="menu-icon">
                    <ion-icon :icon="qrCodeOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Riwayat QR</strong>
                    <small>Log penggunaan QR akses gate</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>
              </div>
            </section>

            <section class="menu-section">
              <h3 class="menu-section-title">Pengaturan Akun</h3>
              <div class="menu-group">
                <button type="button" class="menu-row" @click="openChangePassword">
                  <span class="menu-icon">
                    <ion-icon :icon="keyOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Ubah Password</strong>
                    <small>Perbarui keamanan akun Anda</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>

                <button
                  type="button"
                  class="menu-row"
                  :disabled="emailLocked || savingContact"
                  @click="openContactModal('email')"
                >
                  <span class="menu-icon">
                    <ion-icon :icon="mailOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Ubah Email</strong>
                    <small>{{ emailLocked ? 'Email sudah pernah diubah' : 'Perbarui alamat email akun' }}</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>

                <button
                  type="button"
                  class="menu-row"
                  :disabled="phoneLocked || savingContact"
                  @click="openContactModal('phone')"
                >
                  <span class="menu-icon">
                    <ion-icon :icon="callOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Ganti Nomor Telepon</strong>
                    <small>{{ phoneLocked ? 'Nomor sudah pernah diubah' : 'Verifikasi via OTP WhatsApp' }}</small>
                  </span>
                  <ion-icon :icon="chevronForwardOutline" class="menu-chevron" />
                </button>

                <button
                  v-if="showWebPushRow"
                  type="button"
                  class="menu-row"
                  :disabled="enablingWebPush"
                  @click="handleEnableWebPush"
                >
                  <span class="menu-icon">
                    <ion-icon :icon="notificationsOutline" />
                  </span>
                  <span class="menu-copy">
                    <strong>Notifikasi Push (iPhone / Web)</strong>
                    <small>{{ webPushSubtitle }}</small>
                  </span>
                  <span class="theme-chip">{{ webPushStatus === 'granted' ? 'Aktif' : enablingWebPush ? '...' : 'Aktifkan' }}</span>
                </button>

                <button type="button" class="menu-row" @click="toggleThemeMode">
                  <span class="menu-icon">
                    <ion-icon :icon="themeIcon" />
                  </span>
                  <span class="menu-copy">
                    <strong>Tampilan Aplikasi</strong>
                    <small>{{ themeMode === 'dark' ? 'Mode Gelap aktif' : 'Mode Terang aktif' }}</small>
                  </span>
                  <span class="theme-chip">{{ themeMode === 'dark' ? 'Gelap' : 'Terang' }}</span>
                </button>
              </div>
            </section>

            <section class="logout-section">
              <button type="button" class="logout-btn" @click="logout">
                <ion-icon :icon="logOutOutline" />
                <span>Keluar dari Akun</span>
              </button>
            </section>
          </template>

          <!-- Viewing Another Employee Profile (?nik=...) -->
          <section v-else class="menu-section">
            <h3 class="menu-section-title">Informasi Kerja</h3>
            <div class="detail-list">
              <div v-for="item in workFields" :key="item.label" class="detail-item">
                <span>{{ item.label }}</span>
                <strong>{{ shown(item.value, item.label) }}</strong>
              </div>
            </div>
          </section>
        </template>

        <!-- Detail Info Sheet Modal -->
        <ion-modal :is-open="infoSheetOpen" class="info-sheet-modal" @didDismiss="closeInfoSheet">
          <div class="info-sheet-shell">
            <header class="android-topbar">
              <button type="button" class="android-topbar-back" aria-label="Tutup" @click="closeInfoSheet">
                <ion-icon :icon="arrowBackOutline" />
              </button>
              <h1 class="android-topbar-title">{{ infoSheetTitle }}</h1>
            </header>
            <div class="info-sheet-body">
              <div class="detail-list">
                <div v-for="item in activeInfoFields" :key="item.label" class="detail-item">
                  <span>{{ item.label }}</span>
                  <strong>{{ shown(item.value, item.label) }}</strong>
                </div>
              </div>
            </div>
          </div>
        </ion-modal>

        <!-- Riwayat QR Sheet Modal -->
        <ion-modal :is-open="qrHistoryOpen" class="info-sheet-modal" @didDismiss="closeQrHistorySheet">
          <div class="info-sheet-shell">
            <header class="android-topbar">
              <button type="button" class="android-topbar-back" aria-label="Tutup" @click="closeQrHistorySheet">
                <ion-icon :icon="arrowBackOutline" />
              </button>
              <h1 class="android-topbar-title">Riwayat QR</h1>
            </header>
            <div class="info-sheet-body">
              <p v-if="qrHistoryError" class="error-banner">{{ qrHistoryError }}</p>
              <div v-if="qrHistoryLoading && !qrHistoryLogs.length" class="qr-history-state">
                Memuat riwayat QR...
              </div>
              <div v-else-if="!qrHistoryLogs.length" class="qr-history-state">
                Belum ada riwayat penggunaan QR akses gate.
              </div>
              <template v-else>
                <div class="detail-list">
                  <div v-for="log in qrHistoryLogs" :key="log.id" class="detail-item">
                    <span>{{ formatQrTimestamp(log.used_at || log.created_at) }}</span>
                    <strong>{{ log.reason }}</strong>
                  </div>
                </div>
                <button
                  v-if="qrHistoryPage < qrHistoryLastPage"
                  type="button"
                  class="load-more-btn"
                  :disabled="qrHistoryLoading"
                  @click="loadQrHistory(qrHistoryPage + 1)"
                >
                  {{ qrHistoryLoading ? 'Memuat...' : 'Muat Lebih Banyak' }}
                </button>
              </template>
            </div>
          </div>
        </ion-modal>

        <ion-modal :is-open="photoModalOpen" class="profile-modal" @didDismiss="closePhotoModal">
          <section class="profile-modal-card">
            <h2>Preview Foto Profil</h2>
            <p>Pastikan foto sudah sesuai sebelum disimpan.</p>
            <img v-if="photoPreviewUrl" :src="photoPreviewUrl" alt="Preview foto profil" class="photo-preview" />
            <div class="modal-actions">
              <ion-button fill="outline" :disabled="uploadingPhoto" @click="closePhotoModal">Batal</ion-button>
              <ion-button :disabled="uploadingPhoto || !selectedPhoto" @click="savePhoto">
                {{ uploadingPhoto ? 'Menyimpan...' : 'Simpan Foto' }}
              </ion-button>
            </div>
          </section>
        </ion-modal>

        <ion-modal :is-open="contactModalOpen" class="profile-modal" @didDismiss="closeContactModal">
          <section class="profile-modal-card">
            <h2>{{ contactMode === 'email' ? 'Ubah Email' : 'Ganti Nomor Telepon' }}</h2>
            <p v-if="contactMode === 'email'">Email hanya dapat diubah satu kali melalui aplikasi.</p>
            <p v-else-if="phoneStep === 'input'">OTP akan dikirim ke nomor WhatsApp baru untuk memastikan nomor valid.</p>
            <p v-else>Kode OTP telah dikirim. Masukkan 6 digit kode sebelum menyimpan nomor.</p>

            <label class="modal-field">
              <span>{{ contactMode === 'email' ? 'Email baru' : 'Nomor WhatsApp baru' }}</span>
              <input
                v-model.trim="contactValue"
                :type="contactMode === 'email' ? 'email' : 'tel'"
                :disabled="contactMode === 'phone' && phoneStep === 'otp'"
                :placeholder="contactMode === 'email' ? 'nama@email.com' : '081234567890'"
              />
            </label>

            <label v-if="contactMode === 'phone' && phoneStep === 'otp'" class="modal-field">
              <span>Kode OTP</span>
              <input v-model.trim="phoneOtp" inputmode="numeric" maxlength="6" placeholder="6 digit OTP" />
            </label>

            <p v-if="contactMessage" class="modal-feedback" :class="{ danger: contactHasError }">
              {{ contactMessage }}
            </p>

            <div class="modal-actions">
              <ion-button fill="outline" :disabled="savingContact" @click="closeContactModal">Batal</ion-button>
              <ion-button v-if="contactMode === 'email'" :disabled="savingContact" @click="saveEmail">
                {{ savingContact ? 'Menyimpan...' : 'Simpan Email' }}
              </ion-button>
              <ion-button
                v-else-if="phoneStep === 'input'"
                :disabled="savingContact"
                @click="sendPhoneOtp"
              >
                {{ savingContact ? 'Mengirim...' : 'Kirim OTP' }}
              </ion-button>
              <ion-button v-else :disabled="savingContact || phoneOtp.length !== 6" @click="savePhone">
                {{ savingContact ? 'Menyimpan...' : 'Verifikasi & Simpan' }}
              </ion-button>
            </div>
          </section>
        </ion-modal>

        <ion-modal :is-open="qrReasonModalOpen" class="profile-modal" @didDismiss="closeQrReasonModal">
          <section class="profile-modal-card">
            <h2>Alasan Menggunakan QR Gate</h2>
            <p>Isi alasan sebelum QR akses gate ditampilkan. HRD akan menerima notifikasi penggunaan QR ini.</p>

            <label class="modal-field">
              <span>Alasan</span>
              <textarea
                v-model.trim="qrReason"
                rows="4"
                maxlength="500"
                placeholder="Contoh: kartu akses tertinggal"
              ></textarea>
            </label>

            <p v-if="qrReasonMessage" class="modal-feedback danger">
              {{ qrReasonMessage }}
            </p>

            <div class="modal-actions">
              <ion-button fill="outline" :disabled="qrReasonSaving" @click="closeQrReasonModal">Batal</ion-button>
              <ion-button :disabled="qrReasonSaving || qrReason.trim().length < 5" @click="submitQrReason">
                {{ qrReasonSaving ? 'Menyimpan...' : 'Tampilkan QR' }}
              </ion-button>
            </div>
          </section>
        </ion-modal>

        <ion-modal :is-open="qrModalOpen" class="profile-modal" @didDismiss="closeQrModal">
          <section class="profile-modal-card profile-qr-modal">
            <h2>QR Akses Gate</h2>
            <p>{{ profileName }} · {{ employee?.nik || username }}</p>

            <div class="qr-frame">
              <img v-if="qrDataUrl" :src="qrDataUrl" alt="QR karyawan" />
              <span v-else>Memuat QR...</span>
            </div>

            <div class="modal-actions">
              <ion-button fill="outline" @click="refreshQrCode">Refresh</ion-button>
              <ion-button @click="closeQrModal">Tutup</ion-button>
            </div>
          </section>
        </ion-modal>

      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonAvatar, IonButton, IonContent, IonIcon, IonModal, IonPage, IonRefresher, IonRefresherContent, onIonViewWillEnter } from '@ionic/vue'
import type { RefresherCustomEvent } from '@ionic/vue'
import {
  arrowBackOutline,
  briefcaseOutline,
  businessOutline,
  calendarOutline,
  cameraOutline,
  callOutline,
  chevronForwardOutline,
  fileTrayFullOutline,
  gitNetworkOutline,
  homeOutline,
  idCardOutline,
  layersOutline,
  locationOutline,
  logOutOutline,
  mailOutline,
  peopleOutline,
  personOutline,
  qrCodeOutline,
  ribbonOutline,
  schoolOutline,
  walletOutline,
  moonOutline,
  notificationsOutline,
  keyOutline,
  settingsOutline,
  sunnyOutline,
} from 'ionicons/icons'
import QRCode from 'qrcode'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import SecureImage from '@/components/SecureImage.vue'
import { useRoute, useRouter } from 'vue-router'
import { apiErrorMessage } from '@/services/api'
import { authState, logoutEmployee, updateEmployeePhoto } from '@/services/auth'
import {
  getStaffEmployeeProfile,
  getStaffGateQrUsages,
  getStaffProfile,
  logStaffGateQrReason,
  requestStaffProfilePhoneOtp,
  updateStaffProfileContact,
  updateStaffProfilePhoto,
  type StaffGateQrUsageLog,
  type StaffProfile,
} from '@/services/staff'
import { themeMode, toggleTheme } from '@/services/theme'
import { formatDate } from '@/utils/formatters'
import { setSecureScreen } from '@/services/secureScreen'
import { Capacitor } from '@capacitor/core'
import {
  enableWebPushNotifications,
  getWebPushStatus,
  sendTestPushNotification,
} from '@/services/pushNotifications'
import { showAppAlert } from '@/services/alerts'

type ProfileField = {
  label: string
  value: unknown
  icon: string
}

const router = useRouter()
const route = useRoute()
const profile = ref<StaffProfile | null>(null)
const loading = ref(false)
const errorMessage = ref('')
const settingsOpen = ref(false)
const uploadingPhoto = ref(false)
const savingContact = ref(false)
const photoInput = ref<HTMLInputElement | null>(null)
const photoModalOpen = ref(false)
const selectedPhoto = ref<File | null>(null)
const photoPreviewUrl = ref('')
const contactModalOpen = ref(false)
const contactMode = ref<'email' | 'phone'>('phone')
const contactValue = ref('')
const phoneOtp = ref('')
const phoneStep = ref<'input' | 'otp'>('input')
const contactMessage = ref('')
const contactHasError = ref(false)
const qrReasonModalOpen = ref(false)
const qrReason = ref('')
const qrReasonSaving = ref(false)

const showWebPushRow = computed(() => !Capacitor.isNativePlatform())
const webPushStatus = ref(getWebPushStatus())
const enablingWebPush = ref(false)
const webPushSubtitle = computed(() => {
  if (webPushStatus.value === 'granted') return 'Notifikasi aktif di perangkat ini'
  if (webPushStatus.value === 'denied') return 'Diblokir di pengaturan browser/iPhone'
  if (webPushStatus.value === 'unconfigured') return 'Menunggu konfigurasi Firebase Web'
  if (webPushStatus.value === 'unsupported') return 'Pasang lewat Add to Home Screen di iPhone'
  return 'Ketuk untuk menerima notifikasi HRIS'
})

async function handleEnableWebPush() {
  if (enablingWebPush.value) return
  enablingWebPush.value = true
  try {
    const result = await enableWebPushNotifications()
    webPushStatus.value = getWebPushStatus()
    await showAppAlert({
      header: result.ok ? 'Notifikasi Aktif' : 'Notifikasi Belum Aktif',
      message: result.message,
      type: result.ok ? 'success' : 'warning',
    })
  } finally {
    enablingWebPush.value = false
  }
}

type InfoSheetSection = 'work' | 'personal' | 'payroll'
const infoSheetOpen = ref(false)
const activeInfoSection = ref<InfoSheetSection>('work')

const infoSheetTitle = computed(() => {
  if (activeInfoSection.value === 'personal') return 'Kontak & Pribadi'
  if (activeInfoSection.value === 'payroll') return 'Keluarga & Payroll'
  return 'Informasi Kerja'
})

const activeInfoFields = computed(() => {
  if (activeInfoSection.value === 'personal') return personalFields.value
  if (activeInfoSection.value === 'payroll') return familyAndPayrollFields.value
  return workFields.value
})

function openInfoSheet(section: InfoSheetSection) {
  activeInfoSection.value = section
  infoSheetOpen.value = true
}

function closeInfoSheet() {
  infoSheetOpen.value = false
}

const qrHistoryOpen = ref(false)
const qrHistoryLoading = ref(false)
const qrHistoryError = ref('')
const qrHistoryLogs = ref<StaffGateQrUsageLog[]>([])
const qrHistoryPage = ref(1)
const qrHistoryLastPage = ref(1)

function formatQrTimestamp(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date) + ' WIB'
}

async function loadQrHistory(page = 1) {
  qrHistoryLoading.value = true
  qrHistoryError.value = ''
  try {
    const response = await getStaffGateQrUsages(page, 15)
    qrHistoryLogs.value = page === 1 ? response.data : [...qrHistoryLogs.value, ...response.data]
    qrHistoryPage.value = response.current_page
    qrHistoryLastPage.value = response.last_page
  } catch (error) {
    qrHistoryError.value = apiErrorMessage(error, 'Riwayat QR tidak dapat dimuat.')
  } finally {
    qrHistoryLoading.value = false
  }
}

function openQrHistorySheet() {
  qrHistoryOpen.value = true
  void loadQrHistory(1)
}

function closeQrHistorySheet() {
  qrHistoryOpen.value = false
}
const qrReasonMessage = ref('')
const qrModalOpen = ref(false)
const qrDataUrl = ref('')
const qrAccessDateCode = ref('')
const testingPush = ref(false)

const selectedNik = computed(() => {
  const nik = route.query.nik
  return typeof nik === 'string' && nik.trim() ? nik.trim() : ''
})
const canEditProfile = computed(
  () => profile.value?.editable !== false && (!selectedNik.value || selectedNik.value === authState.user?.username),
)
const shouldSecureScreen = computed(
  () => Boolean(selectedNik.value && selectedNik.value !== authState.user?.username),
)

function toggleSettingsMenu() {
  settingsOpen.value = !settingsOpen.value
}

function closeSettingsMenu() {
  settingsOpen.value = false
}
const employee = computed(() => profile.value?.employee)
const profileName = computed(
  () => employee.value?.nama_karyawan || employee.value?.name || authState.user?.name || 'Karyawan',
)
const username = computed(() => profile.value?.user?.username || authState.user?.username || '-')
const positionLabel = computed(
  () => employee.value?.jabatan || employee.value?.posisi || authState.user?.position || 'Karyawan',
)
const departmentLabel = computed(() => employee.value?.departement || employee.value?.divisi || '-')
const photoUrl = computed(() => profile.value?.user?.photo_url || (canEditProfile.value ? authState.user?.photo_url : ''))
const initials = computed(() =>
  profileName.value
    .split(' ')
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase(),
)
const joinDateLabel = computed(() => formatDate(employee.value?.join_date))
const themeIcon = computed(() => (themeMode.value === 'dark' ? sunnyOutline : moonOutline))
const themeToggleLabel = computed(() =>
  themeMode.value === 'dark' ? 'Beralih ke tema terang' : 'Beralih ke tema gelap',
)
const photoLocked = computed(() => profile.value?.user?.can_change_photo === false)
const phoneLocked = computed(() => profile.value?.user?.can_change_phone === false)
const emailLocked = computed(() => profile.value?.user?.can_change_email === false)
const qrEmployeeNik = computed(() => String(employee.value?.nik || username.value || '').trim())
const qrPayload = computed(() =>
  JSON.stringify({
    t: `${qrAccessDateCode.value}${qrEmployeeNik.value.slice(-4)}`,
    m: qrEmployeeNik.value,
    c: qrAccessDateCode.value,
    x: [[9, 100, 374]],
  }),
)

const workFields = computed<ProfileField[]>(() => [
  { label: 'Nama', value: profileName.value, icon: personOutline },
  { label: 'Jabatan', value: positionLabel.value, icon: briefcaseOutline },
  { label: 'Departemen', value: departmentLabel.value, icon: businessOutline },
  { label: 'Unit', value: employee.value?.unit, icon: layersOutline },
  { label: 'Atasan Langsung', value: employee.value?.nama_atasan_langsung, icon: personOutline },
  { label: 'Atasan Tidak Langsung', value: employee.value?.atasan_tidak_langsung, icon: gitNetworkOutline },
])

const personalFields = computed<ProfileField[]>(() => [
  { label: 'Email', value: profile.value?.user?.email || employee.value?.email, icon: mailOutline },
  { label: 'Nomor HP', value: employee.value?.no_hp, icon: callOutline },
  { label: 'Tempat Lahir', value: employee.value?.tempat_lahir, icon: locationOutline },
  { label: 'Tanggal Lahir', value: formatDate(employee.value?.tanggal_lahir), icon: calendarOutline },
  { label: 'Jenis Kelamin', value: employee.value?.jenis_kelamin, icon: personOutline },
  { label: 'Agama', value: employee.value?.agama, icon: ribbonOutline },
  { label: 'Kewarganegaraan', value: employee.value?.kewarganegaraan, icon: homeOutline },
  { label: 'Alamat', value: employee.value?.alamat, icon: locationOutline },
])

const familyAndPayrollFields = computed<ProfileField[]>(() => [
  { label: 'Pendidikan Terakhir', value: employee.value?.pendidikan_terakhir, icon: schoolOutline },
  { label: 'Institusi', value: employee.value?.nama_institusi, icon: schoolOutline },
  { label: 'Jurusan', value: employee.value?.jurusan, icon: schoolOutline },
  { label: 'Nama Pasangan', value: employee.value?.nama_pasangan, icon: peopleOutline },
  { label: 'Nama Ayah', value: employee.value?.nama_ayah, icon: peopleOutline },
  { label: 'Nama Ibu', value: employee.value?.nama_ibu, icon: peopleOutline },
  { label: 'Kontak Darurat', value: employee.value?.kontak_darurat_nama, icon: callOutline },
  { label: 'Hubungan Kontak', value: employee.value?.kontak_darurat_hubungan, icon: peopleOutline },
  { label: 'Nomor Darurat', value: employee.value?.kontak_darurat_no_hp, icon: callOutline },
  { label: 'Nama Rekening', value: employee.value?.account_name, icon: walletOutline },
  { label: 'Bank', value: employee.value?.bank, icon: walletOutline },
  { label: 'Nomor Rekening', value: employee.value?.no_rekening, icon: fileTrayFullOutline },
  { label: 'NPWP', value: employee.value?.no_npwp || (employee.value?.npwp ? 'Terdaftar' : '-'), icon: idCardOutline },
  { label: 'BPJS', value: employee.value?.no_bpjs || (employee.value?.bpjs ? 'Terdaftar' : '-'), icon: idCardOutline },
])

async function loadProfile(force = false) {
  loading.value = true
  errorMessage.value = ''
  try {
    profile.value = selectedNik.value
      ? await getStaffEmployeeProfile(selectedNik.value, { force })
      : await getStaffProfile({ force })
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, 'Profil tidak dapat dimuat.')
  } finally {
    loading.value = false
  }
}

async function refreshProfile(event: RefresherCustomEvent) {
  await loadProfile(true)
  event.target.complete()
}

function shown(value: unknown, label?: string) {
  if (value === null || value === undefined || value === '') return '-'

  if (label === 'Jenis Kelamin') {
    const normalized = String(value).trim().toUpperCase()
    if (normalized === 'L') return 'Laki laki'
    if (normalized === 'P') return 'Perempuan'
  }

  return String(value)
}

async function logout() {
  await logoutEmployee()
  await router.replace('/login')
}

function toggleThemeMode() {
  toggleTheme()
}

async function openChangePassword() {
  settingsOpen.value = false
  await router.push('/change-password')
}

async function testPushNotification() {
  settingsOpen.value = false
  testingPush.value = true
  try {
    const response = await sendTestPushNotification()
    await showAppAlert({ header: 'Test Push', message: response.message, type: response.sent > 0 ? 'success' : 'warning' })
  } catch (error) {
    await showAppAlert({ header: 'Test Push Gagal', message: apiErrorMessage(error, 'Push notification tidak dapat dites.'), type: 'danger' })
  } finally {
    testingPush.value = false
  }
}

function openPhotoPicker() {
  settingsOpen.value = false
  if (photoLocked.value) {
    errorMessage.value = `Foto profil baru dapat diganti pada ${profile.value?.user?.photo_change_available_label || 'jadwal berikutnya'}.`
    return
  }
  photoInput.value?.click()
}

async function choosePhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const photo = input.files?.[0]
  if (!photo) return

  errorMessage.value = ''
  if (!['image/png', 'image/jpeg'].includes(photo.type)) {
    errorMessage.value = 'Foto profil harus berformat PNG, JPG, atau JPEG.'
    input.value = ''
    return
  }
  if (photo.size > 5 * 1024 * 1024) {
    errorMessage.value = 'Ukuran foto profil maksimal 5 MB.'
    input.value = ''
    return
  }

  try {
    selectedPhoto.value = await compressProfilePhoto(photo)
    photoPreviewUrl.value = URL.createObjectURL(selectedPhoto.value)
    photoModalOpen.value = true
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Foto profil tidak dapat diproses.'
    input.value = ''
  }
}

async function savePhoto() {
  if (!selectedPhoto.value) return

  uploadingPhoto.value = true
  try {
    const response = await updateStaffProfilePhoto(selectedPhoto.value)
    if (profile.value) Object.assign(profile.value.user, response)
    updateEmployeePhoto(response.photo_url)
    closePhotoModal(true)
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, 'Foto profil tidak dapat diperbarui.')
  } finally {
    uploadingPhoto.value = false
  }
}

function closePhotoModal(force = false) {
  if (uploadingPhoto.value && !force) return
  photoModalOpen.value = false
  selectedPhoto.value = null
  if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
  photoPreviewUrl.value = ''
  if (photoInput.value) photoInput.value.value = ''
}

function compressProfilePhoto(photo: File) {
  return new Promise<File>((resolve, reject) => {
    const image = new Image()
    const objectUrl = URL.createObjectURL(photo)
    image.onload = () => {
      const maxDimension = 1200
      const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('Foto profil tidak dapat dikompres.'))
        return
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(objectUrl)
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Foto profil tidak dapat dikompres.'))
          return
        }
        resolve(new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' }))
      }, 'image/jpeg', 0.82)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Foto profil tidak dapat dibaca.'))
    }
    image.src = objectUrl
  })
}

function openContactModal(mode: 'email' | 'phone') {
  settingsOpen.value = false
  contactMode.value = mode
  contactValue.value = mode === 'email' ? profile.value?.user?.email || '' : employee.value?.no_hp || ''
  phoneOtp.value = ''
  phoneStep.value = 'input'
  contactMessage.value = ''
  contactHasError.value = false
  contactModalOpen.value = true
}

function closeContactModal(force = false) {
  if (savingContact.value && !force) return
  contactModalOpen.value = false
}

function openQrReasonModal() {
  settingsOpen.value = false
  qrReason.value = ''
  qrReasonMessage.value = ''
  qrReasonModalOpen.value = true
}

function closeQrReasonModal(force = false) {
  if (qrReasonSaving.value && !force) return
  qrReasonModalOpen.value = false
}

async function submitQrReason() {
  const reason = qrReason.value.trim()
  if (reason.length < 5) {
    qrReasonMessage.value = 'Alasan minimal 5 karakter.'
    return
  }

  qrReasonSaving.value = true
  qrReasonMessage.value = ''
  try {
    await logStaffGateQrReason(reason)
    closeQrReasonModal(true)
    await openQrModal()
  } catch (error) {
    qrReasonMessage.value = apiErrorMessage(error, 'Alasan QR gate tidak dapat disimpan.')
  } finally {
    qrReasonSaving.value = false
  }
}

async function openQrModal() {
  qrModalOpen.value = true
  await refreshQrCode()
}

function closeQrModal() {
  qrModalOpen.value = false
}

async function refreshQrCode() {
  qrAccessDateCode.value = formatQrDateCode(new Date())
  qrDataUrl.value = await QRCode.toDataURL(qrPayload.value, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 280,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  })
}

function formatQrDateCode(date: Date) {
  const year = String(date.getFullYear()).slice(-2)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}${month}${day}`
}

async function saveEmail() {
  savingContact.value = true
  contactHasError.value = false
  try {
    const response = await updateStaffProfileContact({ email: contactValue.value })
    if (profile.value) {
      Object.assign(profile.value.user, response.user)
      Object.assign(profile.value.employee, response.employee)
    }
    closeContactModal(true)
  } catch (error) {
    contactHasError.value = true
    contactMessage.value = apiErrorMessage(error, 'Email tidak dapat diperbarui.')
  } finally {
    savingContact.value = false
  }
}

async function sendPhoneOtp() {
  savingContact.value = true
  contactHasError.value = false
  try {
    const response = await requestStaffProfilePhoneOtp(contactValue.value)
    phoneStep.value = 'otp'
    contactMessage.value = response.message
  } catch (error) {
    contactHasError.value = true
    contactMessage.value = apiErrorMessage(error, 'Kode OTP tidak dapat dikirim.')
  } finally {
    savingContact.value = false
  }
}

async function savePhone() {
  savingContact.value = true
  contactHasError.value = false
  try {
    const response = await updateStaffProfileContact({ no_hp: contactValue.value, phone_otp: phoneOtp.value })
    if (profile.value) {
      Object.assign(profile.value.user, response.user)
      Object.assign(profile.value.employee, response.employee)
    }
    closeContactModal(true)
  } catch (error) {
    contactHasError.value = true
    contactMessage.value = apiErrorMessage(error, 'Nomor telepon tidak dapat diperbarui.')
  } finally {
    savingContact.value = false
  }
}

function handleOpenOwnProfile() {
  if (route.query.nik) {
    void router.replace({ path: '/tabs/profile', query: {} })
  } else if (profile.value?.editable === false) {
    void loadProfile(true)
  }
}

onIonViewWillEnter(() => {
  const loadedNik = profile.value?.employee?.nik || profile.value?.user?.username || ''
  const targetNik = selectedNik.value || authState.user?.username || ''
  if (targetNik && loadedNik && loadedNik !== targetNik) {
    void loadProfile(true)
  } else if (!selectedNik.value && profile.value?.editable === false) {
    void loadProfile(true)
  }
})

onMounted(() => {
  void loadProfile(true)
  window.addEventListener('open-own-profile', handleOpenOwnProfile)
})
watch(selectedNik, () => {
  closeSettingsMenu()
  void loadProfile(true)
})
watch(() => route.fullPath, () => {
  closeSettingsMenu()
})
watch(shouldSecureScreen, (enabled) => {
  void setSecureScreen(enabled)
}, { immediate: true })
onUnmounted(() => {
  closeSettingsMenu()
  window.removeEventListener('open-own-profile', handleOpenOwnProfile)
  void setSecureScreen(false)
  if (photoPreviewUrl.value) URL.revokeObjectURL(photoPreviewUrl.value)
})
</script>

<style scoped>
.profile-page {
  --background: var(--hris-bg);
}

.topbar-action-btn {
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--hris-text-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.topbar-action-btn:active {
  background: var(--hris-soft-surface-2);
}

.topbar-action-btn ion-icon {
  font-size: 22px;
}

.profile-shell {
  padding: 14px 16px 32px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.error-banner {
  margin: 0;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--hris-status-danger-bg);
  color: var(--hris-status-danger-text);
  font-size: 13px;
}

.hidden-input {
  display: none;
}

/* Compact Horizontal Identity Card */
.identity-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  box-shadow: var(--hris-shadow-sm);
}

.avatar-wrap {
  position: relative;
  flex-shrink: 0;
}

.profile-avatar {
  width: 60px;
  height: 60px;
  border: 2px solid var(--hris-border);
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
  font-size: 18px;
  font-weight: 700;
}

.profile-avatar span {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
}

.avatar-edit-btn {
  position: absolute;
  right: -4px;
  bottom: -4px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid var(--hris-surface);
  background: var(--ion-color-primary);
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.avatar-edit-btn ion-icon {
  font-size: 13px;
}

.identity-copy {
  min-width: 0;
  flex: 1;
}

.identity-copy h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--hris-text-dark);
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.identity-role {
  margin: 3px 0 0;
  font-size: 13px;
  color: var(--hris-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.identity-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 12px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

/* Android Account Menu List */
.menu-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.menu-section-title {
  margin: 0 0 0 2px;
  font-size: 13px;
  font-weight: 700;
  color: var(--hris-text-secondary);
}

.menu-group {
  display: flex;
  flex-direction: column;
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.menu-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 58px;
  padding: 10px 14px;
  border: 0;
  background: transparent;
  color: var(--hris-text-dark);
  text-align: left;
  cursor: pointer;
}

.menu-row + .menu-row {
  border-top: 1px solid var(--hris-border);
}

.menu-row:active {
  background: var(--hris-surface-subtle);
}

.menu-row:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.menu-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--hris-primary-soft);
  color: var(--ion-color-primary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.menu-icon ion-icon {
  font-size: 18px;
}

.menu-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.menu-copy strong {
  font-size: 14px;
  font-weight: 600;
  color: var(--hris-text-dark);
  line-height: 1.25;
}

.menu-copy small {
  font-size: 12px;
  color: var(--hris-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.menu-chevron {
  font-size: 18px;
  color: var(--hris-text-muted);
  flex-shrink: 0;
}

.theme-chip {
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--hris-soft-surface-2);
  color: var(--hris-text-secondary);
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

/* Logout Button */
.logout-section {
  padding-top: 2px;
}

.logout-btn {
  width: 100%;
  min-height: 46px;
  border: 1px solid rgba(220, 38, 38, 0.22);
  border-radius: 10px;
  background: var(--hris-status-danger-bg);
  color: var(--hris-status-danger-text);
  font-size: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.logout-btn ion-icon {
  font-size: 19px;
}

/* Detail Info Sheet Modal */
.info-sheet-modal {
  --width: 100%;
  --height: 100%;
  --border-radius: 0;
}

.info-sheet-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--hris-bg);
}

.info-sheet-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.detail-list {
  display: flex;
  flex-direction: column;
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 12px 16px;
}

.detail-item + .detail-item {
  border-top: 1px solid var(--hris-border);
}

.detail-item span {
  font-size: 12px;
  font-weight: 500;
  color: var(--hris-text-muted);
}

.detail-item strong {
  font-size: 14px;
  font-weight: 600;
  color: var(--hris-text-dark);
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.qr-history-state {
  padding: 28px 16px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-muted);
  text-align: center;
  font-size: 13px;
}

.load-more-btn {
  width: 100%;
  min-height: 44px;
  margin-top: 12px;
  border: 1px solid var(--hris-border);
  border-radius: 10px;
  background: var(--hris-surface);
  color: var(--ion-color-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.load-more-btn:disabled {
  opacity: 0.55;
}

/* Modals (Photo, Contact, QR) */
.profile-modal {
  --background: transparent;
  --height: auto;
  --width: min(92vw, 400px);
  --border-radius: 16px;
}

.profile-modal-card {
  padding: 18px;
  border-radius: 16px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-dark);
}

.profile-modal-card h2 {
  margin: 0;
  color: var(--hris-text-dark);
  font-size: 17px;
  font-weight: 700;
}

.profile-modal-card p {
  margin: 6px 0 0;
  color: var(--hris-text-secondary);
  font-size: 13px;
  line-height: 1.45;
}

.photo-preview {
  display: block;
  width: min(100%, 240px);
  max-height: 260px;
  margin: 14px auto 0;
  border-radius: 12px;
  object-fit: cover;
}

.modal-field {
  display: grid;
  gap: 6px;
  margin-top: 14px;
}

.modal-field span {
  color: var(--hris-text-secondary);
  font-size: 13px;
  font-weight: 600;
}

.modal-field input,
.modal-field textarea {
  width: 100%;
  min-height: 44px;
  padding: 10px 12px;
  border: 1px solid var(--hris-input-border);
  border-radius: 10px;
  outline: none;
  background: var(--hris-input-bg);
  color: var(--hris-text-dark);
  font-size: 14px;
}

.modal-field textarea {
  min-height: 90px;
  resize: vertical;
  line-height: 1.45;
}

.modal-field input:focus,
.modal-field textarea:focus {
  border-color: var(--hris-input-focus-border);
  box-shadow: var(--hris-input-focus-shadow);
}

.modal-feedback {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--hris-status-success-bg);
  color: var(--hris-status-success-text) !important;
}

.modal-feedback.danger {
  background: var(--hris-status-danger-bg);
  color: var(--hris-status-danger-text) !important;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.modal-actions ion-button {
  min-height: 40px;
  margin: 0;
  --border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  text-transform: none;
}

.profile-qr-modal {
  text-align: center;
}

.qr-frame {
  display: grid;
  width: min(100%, 280px);
  aspect-ratio: 1;
  place-items: center;
  margin: 14px auto 12px;
  padding: 12px;
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  background: #FFFFFF;
}

.qr-frame img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.qr-frame span {
  color: #64748B;
  font-size: 13px;
  font-weight: 600;
}

/* Skeleton */
@keyframes shimmer {
  0% { opacity: 0.4; }
  50% { opacity: 0.75; }
  100% { opacity: 0.4; }
}

.skeleton-wrap {
  display: grid;
  gap: 12px;
}

.skeleton-identity,
.skeleton-row {
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  animation: shimmer 1.4s ease-in-out infinite;
}

.skeleton-identity {
  height: 92px;
}

.skeleton-row {
  height: 58px;
}
</style>
