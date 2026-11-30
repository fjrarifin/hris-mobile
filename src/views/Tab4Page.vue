<template>
  <ion-page>
    <ion-content fullscreen class="guide-page">
      <header class="android-topbar">
        <button type="button" class="android-topbar-back" aria-label="Kembali" @click="router.back()">
          <ion-icon :icon="arrowBackOutline" />
        </button>
        <h1 class="android-topbar-title">Pusat Bantuan</h1>
      </header>

      <main class="guide-shell">
        <!-- Search Input -->
        <label class="guide-search">
          <ion-icon :icon="searchOutline" aria-hidden="true" />
          <input
            v-model.trim="searchQuery"
            type="search"
            placeholder="Cari topik panduan, misal: cuti, lembur, foto..."
          />
        </label>

        <!-- Category Filter Chips -->
        <div class="category-chips" role="tablist" aria-label="Kategori panduan">
          <button
            v-for="cat in categoryTabs"
            :key="cat.value"
            type="button"
            class="category-chip"
            :class="{ active: activeCategory === cat.value }"
            @click="activeCategory = cat.value"
          >
            {{ cat.label }}
          </button>
        </div>

        <!-- Clean Android Help Topic List -->
        <section class="topic-list-wrap">
          <div v-if="!filteredSections.length" class="empty-topics">
            Topik "{{ searchQuery }}" tidak ditemukan. Coba kata kunci lain atau tanyakan ke Nova AI.
          </div>

          <div v-else class="topic-list">
            <button
              v-for="item in filteredSections"
              :key="item.title"
              type="button"
              class="topic-row"
              @click="openArticle(item)"
            >
              <span class="topic-copy">
                <strong>{{ item.title }}</strong>
                <small>{{ item.note }}</small>
              </span>
              <ion-icon :icon="chevronForwardOutline" class="topic-chevron" />
            </button>
          </div>
        </section>

        <!-- Direct Escalation to Nova AI -->
        <section class="help-footer-card">
          <div class="help-footer-copy">
            <strong>Masih butuh bantuan?</strong>
            <p>Tanyakan langsung seputar saldo cuti, shift, atau SOP HRIS ke Nova AI.</p>
          </div>
          <button type="button" class="help-nova-btn" @click="router.push('/tabs/nova')">
            <ion-icon :icon="chatbubbleEllipsesOutline" />
            <span>Tanya Nova AI</span>
          </button>
        </section>
      </main>

      <!-- Clean Android Article Reading Sheet -->
      <ion-modal :is-open="Boolean(selectedArticle)" class="article-modal" @didDismiss="selectedArticle = null">
        <div v-if="selectedArticle" class="article-shell">
          <header class="android-topbar">
            <button type="button" class="android-topbar-back" aria-label="Tutup" @click="selectedArticle = null">
              <ion-icon :icon="arrowBackOutline" />
            </button>
            <h1 class="android-topbar-title">{{ selectedArticle.title }}</h1>
          </header>

          <div class="article-body">
            <span class="article-category-tag">{{ selectedArticle.group }}</span>
            <p class="article-summary">{{ selectedArticle.note }}</p>

            <div class="article-steps-card">
              <h2>Langkah-langkah</h2>
              <ol class="article-steps">
                <li v-for="(step, idx) in selectedArticle.steps" :key="idx">
                  <span class="step-num">{{ idx + 1 }}</span>
                  <span class="step-text">{{ step }}</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonModal, IonPage } from '@ionic/vue'
import {
  arrowBackOutline,
  chatbubbleEllipsesOutline,
  chevronForwardOutline,
  searchOutline,
} from 'ionicons/icons'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

interface GuideArticle {
  title: string
  group: string
  note: string
  steps: string[]
}

const router = useRouter()
const searchQuery = ref('')
const activeCategory = ref('all')
const selectedArticle = ref<GuideArticle | null>(null)

const categoryTabs = [
  { value: 'all', label: 'Semua' },
  { value: 'Kehadiran & Waktu', label: 'Kehadiran' },
  { value: 'Cuti & Izin', label: 'Cuti & Izin' },
  { value: 'Akun & Keamanan', label: 'Akun' },
]

const sections: GuideArticle[] = [
  {
    title: 'Dashboard & Absen Harian',
    group: 'Kehadiran & Waktu',
    note: 'Absen masuk/pulang dan pantau kalender kehadiran.',
    steps: [
      'Kartu di bagian atas Beranda menampilkan shift hari ini, jam masuk, dan jam pulang.',
      'Tekan tombol Absen Masuk / Absen Pulang di Beranda atau tombol kamera di tengah tab bawah.',
      'Pastikan GPS aktif dan wajah terlihat jelas di dalam panduan kamera sebelum mengambil foto.',
    ],
  },
  {
    title: 'Riwayat Absensi Saya',
    group: 'Kehadiran & Waktu',
    note: 'Cek scan masuk, scan pulang, dan koreksi HRD.',
    steps: [
      'Buka tab Absensi di navigasi bawah untuk melihat riwayat 7 hari terakhir.',
      'Gunakan filter cepat (7 hari, 30 hari, Bulan ini, atau Kustom) untuk mengganti periode.',
      'Status harian ditampilkan dengan kode M (Hadir), A (Alpha), C (Cuti), I (Izin), S (Sakit), PH, atau EO.',
    ],
  },
  {
    title: 'Pengajuan Cuti',
    group: 'Cuti & Izin',
    note: 'Maksimal 5 hari dalam satu pengajuan.',
    steps: [
      'Buka menu Cuti lalu tekan tombol Ajukan Cuti.',
      'Pilih jenis cuti, tanggal mulai, tanggal selesai, dan tuliskan alasan cuti.',
      'Pastikan tanggal tidak bentrok dengan cuti atau PH lain. Pengajuan diteruskan ke atasan lalu HRD.',
    ],
  },
  {
    title: 'Public Holiday (PH)',
    group: 'Cuti & Izin',
    note: 'Berlaku 3 bulan kalender hingga tanggal kedaluwarsa.',
    steps: [
      'Buka menu PH lalu tekan tombol Ajukan Public Holiday.',
      'Pilih hari libur yang masih tersedia dan tentukan tanggal pengambilan sebelum kedaluwarsa.',
      'Setelah disetujui atasan langsung, pengajuan akan diverifikasi oleh HRD.',
    ],
  },
  {
    title: 'Extra Off (EO)',
    group: 'Cuti & Izin',
    note: 'Pengganti hari libur yang bekerja dari periode payroll.',
    steps: [
      'Buka menu EO lalu tekan tombol Ajukan Extra Off.',
      'Pilih periode sumber saldo EO yang masih tersedia dan tentukan tanggal pengambilan.',
      'Pengajuan yang disetujui akan tercatat sebagai kode EO pada kalender absensi.',
    ],
  },
  {
    title: 'Izin & Sakit',
    group: 'Cuti & Izin',
    note: 'Surat dokter wajib dilampirkan untuk jenis Sakit.',
    steps: [
      'Buka menu Izin lalu tekan tombol Ajukan Izin / Sakit.',
      'Pilih tab Izin (isi alasan) atau tab Sakit (unggah file PDF/gambar atau potret langsung surat dokter).',
      'Pengajuan pending masih dapat dibatalkan selama belum diproses atasan.',
    ],
  },
  {
    title: 'Pengajuan Lembur Tim',
    group: 'Kehadiran & Waktu',
    note: 'Khusus atasan yang memiliki bawahan langsung.',
    steps: [
      'Buka menu Lembur Tim lalu tekan tombol Ajukan Lembur.',
      'Pilih satu atau lebih bawahan, tentukan tanggal, jam mulai, jam selesai (1-4 jam), dan alasan.',
      'Pengajuan diteruskan ke HR untuk verifikasi.',
    ],
  },
  {
    title: 'Jadwal & Kehadiran Tim',
    group: 'Kehadiran & Waktu',
    note: 'Pantau kehadiran harian dan shift bawahan.',
    steps: [
      'Gunakan menu Tim Saya untuk memantau status kehadiran bawahan hari ini.',
      'Gunakan menu Kehadiran Tim untuk melihat rekap kehadiran bawahan berdasarkan periode dan status.',
      'Gunakan menu Jadwal Tim (Supervisor) untuk melihat dan mengatur shift bawahan.',
    ],
  },
  {
    title: 'Sesi Login & Keamanan',
    group: 'Akun & Keamanan',
    note: 'Satu perangkat per akun untuk keamanan data.',
    steps: [
      'Satu akun hanya dapat aktif pada satu perangkat dalam satu waktu.',
      'Gunakan menu Keluar dari Akun di halaman Profil saat selesai menggunakan perangkat bersama.',
      'Jika lupa password, gunakan menu Lupa Password di halaman Login untuk menerima OTP WhatsApp.',
    ],
  },
  {
    title: 'Ubah Foto Profil & Password',
    group: 'Akun & Keamanan',
    note: 'Atur foto formal, kontak, password, dan tema.',
    steps: [
      'Buka tab Profil di navigasi bawah.',
      'Tekan ikon kamera pada avatar untuk memperbarui foto profil (maksimal 1 kali dalam 30 hari).',
      'Gunakan menu Pengaturan Akun untuk mengubah password, email, nomor telepon, atau tema Terang/Gelap.',
    ],
  },
]

const filteredSections = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return sections.filter((item) => {
    const matchCategory = activeCategory.value === 'all' || item.group === activeCategory.value
    if (!matchCategory) return false
    if (!q) return true
    return (
      item.title.toLowerCase().includes(q)
      || item.note.toLowerCase().includes(q)
      || item.group.toLowerCase().includes(q)
      || item.steps.some((step) => step.toLowerCase().includes(q))
    )
  })
})

function openArticle(article: GuideArticle) {
  selectedArticle.value = article
}
</script>

<style scoped>
.guide-page {
  --background: var(--hris-bg);
}

.guide-shell {
  padding: 14px 16px 32px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.guide-search {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--hris-input-border);
  background: var(--hris-surface);
  color: var(--hris-text-muted);
}

.guide-search ion-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.guide-search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--hris-text-dark);
  font-size: 14px;
  font-family: inherit;
}

.category-chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.category-chips::-webkit-scrollbar {
  display: none;
}

.category-chip {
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

.category-chip.active {
  border-color: var(--ion-color-primary);
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
}

.topic-list {
  display: flex;
  flex-direction: column;
  background: var(--hris-surface);
  border: 1px solid var(--hris-border);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--hris-shadow-sm);
}

.topic-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 60px;
  padding: 12px 14px;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.topic-row + .topic-row {
  border-top: 1px solid var(--hris-border);
}

.topic-row:active {
  background: var(--hris-surface-subtle);
}

.topic-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.topic-copy strong {
  font-size: 14px;
  font-weight: 600;
  color: var(--hris-text-dark);
  line-height: 1.3;
}

.topic-copy small {
  font-size: 12px;
  color: var(--hris-text-muted);
  line-height: 1.35;
}

.topic-chevron {
  font-size: 18px;
  color: var(--hris-text-muted);
  flex-shrink: 0;
}

.empty-topics {
  padding: 24px 16px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  color: var(--hris-text-muted);
  font-size: 13px;
  text-align: center;
  line-height: 1.45;
}

.help-footer-card {
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.help-footer-copy strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: var(--hris-text-dark);
}

.help-footer-copy p {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.45;
  color: var(--hris-text-secondary);
}

.help-nova-btn {
  width: 100%;
  min-height: 44px;
  border: 1px solid var(--hris-primary-soft-border);
  border-radius: 10px;
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
  font-size: 14px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
}

.help-nova-btn ion-icon {
  font-size: 18px;
}

/* Article Reading Sheet */
.article-modal {
  --width: 100%;
  --height: 100%;
  --border-radius: 0;
}

.article-shell {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--hris-bg);
}

.article-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.article-category-tag {
  align-self: flex-start;
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
  font-size: 12px;
  font-weight: 600;
}

.article-summary {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--hris-text-secondary);
}

.article-steps-card {
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--hris-border);
  background: var(--hris-surface);
}

.article-steps-card h2 {
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: 700;
  color: var(--hris-text-dark);
}

.article-steps {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.article-steps li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.step-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--hris-primary-soft);
  color: var(--hris-primary-text);
  font-size: 12px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 1px;
}

.step-text {
  font-size: 14px;
  line-height: 1.5;
  color: var(--hris-text-dark);
}
</style>
