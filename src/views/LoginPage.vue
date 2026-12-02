<template>
  <ion-page>
    <ion-content fullscreen class="login-page">
      <div class="login-shell">
        <!-- TOP BRAND CANVAS -->
        <aside class="login-brand-panel" aria-label="Informasi Sistem HRIS">
          <div class="brand-inner">
            <div class="brand-emblem">
              <img src="/hris_logo.svg" alt="Logo HRIS" class="login-logo-img" width="72" height="72" />
            </div>

            <div class="brand-headline-block">
              <span class="brand-eyebrow">HOMPIM PLAY PORTAL</span>
              <h1>HRIS</h1>
              <p class="brand-subtitle">Human Resource Information System</p>
            </div>

            <div class="brand-pillar-pills" aria-label="Modul Utama HRIS">
              <span>Kehadiran</span>
              <span>Payroll</span>
              <span>Employee Self Service</span>
            </div>
          </div>
        </aside>

        <!-- BOTTOM FORM SHEET -->
        <section class="login-form-panel" aria-label="Formulir Masuk HRIS">
          <header class="form-panel-head">
            <h2>Masuk ke Akun Anda</h2>
            <p>Masukkan NIK karyawan terdaftar untuk melanjutkan.</p>
          </header>

          <form class="login-form" autocomplete="on" @submit.prevent="submit">
            <div class="form-group">
              <label for="mobile-login-nik">NIK</label>
              <div
                class="input-icon-wrap"
                :class="{ 'field--focus': nikFocus, 'field--error': !!errorMessage }"
              >
                <ion-icon :icon="personOutline" class="field-icon" aria-hidden="true" />
                <input
                  id="mobile-login-nik"
                  v-model.trim="form.username"
                  type="text"
                  name="username"
                  autocomplete="username"
                  inputmode="text"
                  placeholder="Contoh: HPP25120147"
                  class="input-control has-left-icon"
                  :class="{ 'has-right-btn': Boolean(form.username) }"
                  required
                  @focus="nikFocus = true"
                  @blur="nikFocus = false"
                />
                <button
                  v-if="form.username"
                  type="button"
                  class="field-action-btn"
                  aria-label="Hapus NIK"
                  @click="clearSavedNik"
                >
                  <ion-icon :icon="closeOutline" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div class="form-group">
              <label for="mobile-login-password">Password</label>
              <div
                class="input-icon-wrap"
                :class="{ 'field--focus': pwFocus, 'field--error': !!errorMessage }"
              >
                <ion-icon :icon="lockClosedOutline" class="field-icon" aria-hidden="true" />
                <input
                  id="mobile-login-password"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  name="password"
                  autocomplete="current-password"
                  placeholder="Masukkan password Anda"
                  class="input-control has-left-icon has-right-btn"
                  required
                  @focus="pwFocus = true"
                  @blur="pwFocus = false"
                />
                <button
                  type="button"
                  class="field-action-btn"
                  :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'"
                  @click="showPassword = !showPassword"
                >
                  <ion-icon :icon="showPassword ? eyeOffOutline : eyeOutline" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div class="login-options-row">
              <label class="remember-nik-row">
                <input v-model="rememberUsername" type="checkbox" />
                <span>Ingat NIK saya</span>
              </label>
              <button
                type="button"
                class="forgot-password-link"
                @click="router.push('/forgot-password')"
              >
                Lupa password?
              </button>
            </div>

            <button type="submit" class="login-submit-btn" :disabled="loading">
              <ion-spinner v-if="loading" name="crescent" class="submit-spinner" />
              <span>{{ loading ? 'Memverifikasi akses...' : 'Masuk ke HRIS' }}</span>
            </button>
          </form>

          <footer class="form-panel-footer">
            <p>Gunakan NIK dan kata sandi akun HRIS Anda.</p>
            <div class="footer-links">
              <a href="https://wa.me/6282343512356" class="footer-credit-link">
                Build By IT Dept HomPim Play
              </a>
              <span class="footer-dot" aria-hidden="true">·</span>
              <button type="button" class="footer-help-link" @click="showHelp">Panduan</button>
            </div>
            <span class="ver-txt">v{{ appVersion }}</span>
          </footer>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/vue'
import {
  closeOutline,
  eyeOffOutline,
  eyeOutline,
  lockClosedOutline,
  personOutline,
} from 'ionicons/icons'
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showAppAlert } from '@/services/alerts'
import { ApiRequestError, apiErrorMessage, isApiRequestError } from '@/services/api'
import { loginEmployee } from '@/services/auth'
import { checkForAppUpdate } from '@/services/appUpdate'

const router = useRouter()
const appVersion = import.meta.env.VITE_APP_VERSION || '1.8.1'

const form = reactive({ username: '', password: '' })
const loading = ref(false)
const errorMessage = ref('')
const showPassword = ref(false)
const nikFocus = ref(false)
const pwFocus = ref(false)
const rememberUsername = ref(false)
const REMEMBER_USERNAME_KEY = 'hris_mobile_remember_username'

function clearSavedNik() {
  form.username = ''
  rememberUsername.value = false
  localStorage.removeItem(REMEMBER_USERNAME_KEY)
}

function formatSessionTime(value?: string | null) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function activeSessionMessage(error: ApiRequestError) {
  const session = error.data.active_session
  const lastActive = formatSessionTime(session?.last_active_at)
  return `Akun ini sedang login di perangkat lain. Aktivitas terakhir: ${lastActive} WIB.`
}

async function showHelp() {
  await showAppAlert({
    header: 'Bantuan Login',
    message:
      'Gunakan NIK dan password yang diberikan HRD. Jika lupa password, kirim OTP ke nomor WhatsApp yang terdaftar.',
    type: 'info',
    buttons: [
      {
        text: 'Lupa Password',
        handler: () => {
          void router.push('/forgot-password')
        },
      },
      { text: 'Tutup', role: 'cancel' },
    ],
  })
}

async function submit() {
  if (loading.value) return
  loading.value = true
  errorMessage.value = ''

  try {
    await loginEmployee(form.username, form.password)

    if (rememberUsername.value) {
      localStorage.setItem(REMEMBER_USERNAME_KEY, form.username)
    } else {
      localStorage.removeItem(REMEMBER_USERNAME_KEY)
    }

    await router.replace('/tabs/home')
    void checkForAppUpdate({ silent: false })
  } catch (error) {
    let msg = apiErrorMessage(error, 'Login gagal. Periksa NIK dan password.')

    if (isApiRequestError(error)) {
      if (error.data.code === 'ACTIVE_SESSION_EXISTS') {
        msg = activeSessionMessage(error)
      } else if (error.data.code === 'INVALID_CREDENTIALS') {
        msg = 'NIK atau password salah. Silakan coba lagi.'
      } else if (error.data.code === 'ACCOUNT_LOCKED') {
        msg = 'Akun Anda terkunci. Hubungi IT Dept.'
      }
    } else if (error instanceof Error && !(error instanceof ApiRequestError)) {
      msg = error.message
    }

    errorMessage.value = msg

    const fields = document.querySelectorAll<HTMLElement>('.field--error')
    fields.forEach((el) => {
      el.classList.remove('field--shake')
      void el.offsetWidth
      el.classList.add('field--shake')
    })

    await showAppAlert({
      header: 'Login Gagal',
      message: msg,
      type: 'danger',
    })
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const rememberedUsername = localStorage.getItem(REMEMBER_USERNAME_KEY) || ''

  if (rememberedUsername) {
    form.username = rememberedUsername
    rememberUsername.value = true
  }
})
</script>

<style scoped>
.login-page {
  --background: #0b162c;
}

.login-shell {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  background: #0b162c;
}

/* TOP BRAND CANVAS */
.login-brand-panel {
  flex: 1 1 auto;
  min-height: 44vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(max(24px, env(safe-area-inset-top)) + 12px) 24px 44px;
  background:
    radial-gradient(ellipse 75% 55% at 15% 12%, rgba(37, 99, 235, 0.36), transparent 62%),
    radial-gradient(ellipse 65% 50% at 85% 88%, rgba(14, 116, 144, 0.28), transparent 60%),
    linear-gradient(135deg, #0b162c 0%, #15294e 52%, #1d3c7a 100%);
  color: #f8fafc;
}

.brand-inner {
  width: 100%;
  max-width: 380px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 14px;
}

.brand-emblem {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  padding: 4px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(148, 163, 184, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-logo-img {
  width: 72px;
  height: 72px;
  object-fit: cover;
  border-radius: 50%;
  display: block;
}

.brand-headline-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.brand-eyebrow {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: #93c5fd;
}

.brand-headline-block h1 {
  margin: 0;
  font-size: 36px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.08;
  color: #ffffff;
}

.brand-subtitle {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.35;
  color: #dbeafe;
}

.brand-pillar-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.brand-pillar-pills span {
  padding: 6px 12px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.45);
  border: 1px solid rgba(147, 197, 253, 0.3);
  color: #f1f5f9;
  font-size: 12px;
  font-weight: 700;
}

/* BOTTOM FORM SHEET */
.login-form-panel {
  flex: 0 0 auto;
  margin-top: -20px;
  border-radius: 24px 24px 0 0;
  padding: 24px 20px calc(max(20px, env(safe-area-inset-bottom)) + 8px);
  background: var(--hris-surface, #ffffff);
  box-shadow: 0 -12px 32px rgba(2, 6, 23, 0.28);
  position: relative;
  z-index: 2;
}

.form-panel-head {
  margin-bottom: 16px;
}

.form-panel-head h2 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--hris-text-dark, #0f172a);
}

.form-panel-head p {
  margin: 0;
  font-size: 13px;
  color: var(--hris-text-muted, #64748b);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  font-weight: 700;
  color: var(--hris-text-dark, #0f172a);
}

.input-icon-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.field-icon {
  position: absolute;
  left: 12px;
  font-size: 18px;
  color: var(--hris-text-muted, #64748b);
  pointer-events: none;
}

.input-control {
  width: 100%;
  min-height: 44px;
  height: 44px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 14px;
  background: var(--hris-input-bg, #f8fafc);
  border: 1px solid var(--hris-input-border, #cbd5e1);
  color: var(--hris-text-dark, #0f172a);
  caret-color: var(--hris-primary-text, #2563eb);
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease, background-color 0.15s ease;
}

.input-control::placeholder {
  color: var(--hris-text-muted, #64748b);
  opacity: 1;
}

.input-control.has-left-icon {
  padding-left: 40px;
}

.input-control.has-right-btn {
  padding-right: 44px;
}

.input-control:focus {
  background: var(--hris-surface, #ffffff);
  border-color: #1d4ed8;
  box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.16);
}

.field--error .input-control {
  border-color: #dc2626;
}

.field--shake {
  animation: shake 0.32s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

.field-action-btn {
  position: absolute;
  right: 4px;
  width: 38px;
  height: 38px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--hris-text-muted, #64748b);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
}

.login-options-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.remember-nik-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  font-size: 13px;
  font-weight: 500;
  color: var(--hris-text-dark, #1e293b);
  cursor: pointer;
}

.remember-nik-row input[type='checkbox'] {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: #1d4ed8;
}

.forgot-password-link {
  min-height: 40px;
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--hris-primary-text, #1d4ed8);
  cursor: pointer;
}

.login-submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 46px;
  height: 46px;
  border: 0;
  border-radius: 10px;
  background: #1d4ed8;
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.login-submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.submit-spinner {
  width: 18px;
  height: 18px;
  color: #ffffff;
}

.form-panel-footer {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--hris-border, #e2e8f0);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.form-panel-footer p {
  margin: 0;
  font-size: 12px;
  color: var(--hris-text-muted, #64748b);
  text-align: center;
}

.footer-links {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.footer-credit-link,
.footer-help-link {
  font-size: 12px;
  font-weight: 700;
  color: var(--hris-primary-text, #1d4ed8);
  text-decoration: none;
  background: transparent;
  border: 0;
  padding: 0;
  cursor: pointer;
}

.footer-dot,
.ver-txt {
  font-size: 11px;
  color: var(--hris-text-muted, #94a3b8);
}
</style>
