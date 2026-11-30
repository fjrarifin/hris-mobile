<template>
  <ion-page>
    <ion-content fullscreen class="reset-page">
      <header class="android-topbar">
        <button type="button" class="android-topbar-back" aria-label="Kembali" @click="goBack">
          <ion-icon :icon="arrowBackOutline" />
        </button>
        <h1 class="android-topbar-title">{{ title }}</h1>
      </header>

      <main class="reset-shell">
        <section class="heading">
          <p>{{ subtitle }}</p>
        </section>

        <form class="reset-panel" @submit.prevent="submit">
          <template v-if="step === 'nik'">
            <ion-item lines="none" class="field">
              <ion-input
                v-model.trim="form.nik"
                label="NIK Karyawan"
                label-placement="floating"
                name="username"
                autocomplete="username"
                required
              />
            </ion-item>
          </template>

          <template v-else-if="step === 'otp'">
            <ion-item lines="none" class="field">
              <ion-input
                v-model.trim="form.otp"
                label="Kode OTP"
                label-placement="floating"
                inputmode="numeric"
                :maxlength="6"
                autocomplete="one-time-code"
                required
              />
            </ion-item>
            <p class="timer">OTP berlaku dalam {{ timerText }}</p>
          </template>

          <template v-else>
            <ion-item lines="none" class="field">
              <ion-input
                v-model="form.password"
                type="password"
                label="Password baru"
                label-placement="floating"
                autocomplete="new-password"
                required
              />
            </ion-item>
            <ion-item lines="none" class="field">
              <ion-input
                v-model="form.passwordConfirmation"
                type="password"
                label="Konfirmasi password"
                label-placement="floating"
                autocomplete="new-password"
                required
              />
            </ion-item>
          </template>

          <p v-if="message" class="feedback" :class="{ danger: hasError }">{{ message }}</p>

          <ion-button expand="block" type="submit" class="submit-button" :disabled="loading || otpExpired">
            <ion-spinner v-if="loading" name="crescent" />
            <span v-else>{{ submitLabel }}</span>
          </ion-button>

          <button v-if="step === 'otp'" type="button" class="link-button" :disabled="loading" @click="sendOtp">
            Kirim ulang OTP
          </button>
          <button type="button" class="link-button" @click="goBack">
            {{ step === 'nik' ? 'Kembali ke login' : 'Ubah NIK' }}
          </button>
        </form>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonInput, IonItem, IonPage, IonSpinner } from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import { computed, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiErrorMessage } from '@/services/api'
import { requestPasswordOtp, resetForgottenPassword, verifyPasswordOtp } from '@/services/auth'

type ResetStep = 'nik' | 'otp' | 'password'

const router = useRouter()
const step = ref<ResetStep>('nik')
const loading = ref(false)
const message = ref('')
const hasError = ref(false)
const remainingSeconds = ref(0)
const form = reactive({ nik: '', otp: '', password: '', passwordConfirmation: '' })
let timer: number | undefined

const title = computed(() => ({
  nik: 'Lupa Password',
  otp: 'Verifikasi OTP',
  password: 'Buat Password Baru',
})[step.value])
const subtitle = computed(() => ({
  nik: 'Kode OTP akan dikirim ke nomor WhatsApp karyawan yang terdaftar.',
  otp: 'Masukkan 6 digit kode OTP yang dikirim melalui WhatsApp.',
  password: 'Gunakan minimal 8 karakter yang memiliki huruf dan angka.',
})[step.value])
const submitLabel = computed(() => ({
  nik: 'Kirim Kode OTP',
  otp: 'Verifikasi OTP',
  password: 'Simpan Password',
})[step.value])
const timerText = computed(() => {
  const minutes = String(Math.floor(remainingSeconds.value / 60)).padStart(2, '0')
  const seconds = String(remainingSeconds.value % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
})
const otpExpired = computed(() => step.value === 'otp' && remainingSeconds.value === 0)

function startTimer(seconds: number) {
  window.clearInterval(timer)
  remainingSeconds.value = seconds
  timer = window.setInterval(() => {
    remainingSeconds.value = Math.max(0, remainingSeconds.value - 1)
    if (remainingSeconds.value === 0) window.clearInterval(timer)
  }, 1000)
}

async function sendOtp() {
  loading.value = true
  hasError.value = false
  message.value = ''
  try {
    const response = await requestPasswordOtp(form.nik)
    form.otp = ''
    step.value = 'otp'
    startTimer(response.expires_in)
    message.value = response.message
  } catch (error) {
    hasError.value = true
    message.value = apiErrorMessage(error, 'Kode OTP tidak dapat dikirim saat ini.')
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (step.value === 'nik') {
    await sendOtp()
    return
  }

  loading.value = true
  hasError.value = false
  message.value = ''
  try {
    if (step.value === 'otp') {
      const response = await verifyPasswordOtp(form.nik, form.otp)
      step.value = 'password'
      message.value = response.message
      return
    }

    const response = await resetForgottenPassword(form.nik, form.otp, form.password, form.passwordConfirmation)
    await router.replace({ path: '/login', query: { reset: 'success' } })
    void response
  } catch (error) {
    hasError.value = true
    message.value = apiErrorMessage(error, 'Permintaan tidak dapat diproses.')
  } finally {
    loading.value = false
  }
}

async function goBack() {
  if (step.value === 'nik') {
    await router.replace('/login')
    return
  }
  step.value = 'nik'
  form.otp = ''
  message.value = ''
  window.clearInterval(timer)
}

onUnmounted(() => window.clearInterval(timer))
</script>

<style scoped>
.reset-page { --background: var(--hris-bg); }
.reset-shell { padding: 16px; display: flex; flex-direction: column; gap: 14px; max-width: 440px; margin: 0 auto; }
.heading p { margin: 0; color: var(--hris-text-secondary); font-size: 14px; line-height: 1.5; }
.reset-panel { padding: 18px; border: 1px solid var(--hris-border); border-radius: 14px; background: var(--hris-surface); box-shadow: var(--hris-shadow-sm); }
.field { --min-height: 52px; --background: var(--hris-input-bg); --color: var(--hris-text-dark); --border-radius: 10px; --padding-start: 12px; --inner-padding-end: 12px; margin-top: 12px; border: 1px solid var(--hris-input-border); border-radius: 10px; }
.field:first-child { margin-top: 0; }
.feedback, .timer { margin: 12px 0 0; padding: 10px 12px; border-radius: 8px; background: var(--hris-status-success-bg); color: var(--hris-status-success-text); font-size: 13px; line-height: 1.45; }
.feedback.danger { background: var(--hris-status-danger-bg); color: var(--hris-status-danger-text); }
.timer { background: var(--hris-soft-surface-2); color: var(--hris-text-secondary); text-align: center; font-weight: 600; }
.submit-button { margin-top: 16px; min-height: 46px; --border-radius: 10px; --background: var(--hris-primary-button-bg); --background-activated: var(--hris-primary-button-bg-active); --box-shadow: none; font-size: 14px; font-weight: 600; text-transform: none; }
.link-button { display: block; width: 100%; min-height: 44px; margin-top: 8px; border: 0; background: transparent; color: var(--ion-color-primary); font-size: 13px; font-weight: 600; cursor: pointer; }
</style>
