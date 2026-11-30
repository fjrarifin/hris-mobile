<template>
  <ion-page>
    <ion-content fullscreen class="password-page">
      <header class="android-topbar">
        <button type="button" class="android-topbar-back" aria-label="Kembali" @click="goBack">
          <ion-icon :icon="arrowBackOutline" />
        </button>
        <h1 class="android-topbar-title">Ganti Password</h1>
      </header>

      <main class="password-shell">
        <section class="heading">
          <p>Gunakan password baru minimal 8 karakter untuk menjaga keamanan akun Anda.</p>
        </section>

        <form class="password-panel" @submit.prevent="submit">
          <ion-item lines="none" class="field">
            <ion-input
              v-model="form.currentPassword"
              type="password"
              label="Password saat ini"
              label-placement="floating"
              autocomplete="current-password"
              required
            />
          </ion-item>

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

          <p v-if="message" class="feedback" :class="{ danger: hasError }">{{ message }}</p>

          <ion-button expand="block" type="submit" class="submit-button" :disabled="loading">
            <ion-spinner v-if="loading" name="crescent" />
            <span v-else>Simpan Password</span>
          </ion-button>
        </form>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonInput, IonItem, IonPage, IonSpinner } from '@ionic/vue'
import { arrowBackOutline } from 'ionicons/icons'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { apiErrorMessage } from '@/services/api'
import { authState, changeEmployeePassword, logoutEmployee } from '@/services/auth'

const router = useRouter()
const loading = ref(false)
const message = ref('')
const hasError = ref(false)
const form = reactive({
  currentPassword: '',
  password: '',
  passwordConfirmation: '',
})

async function submit() {
  loading.value = true
  message.value = ''
  hasError.value = false

  try {
    await changeEmployeePassword(form.currentPassword, form.password, form.passwordConfirmation)
    await router.replace('/tabs/home')
  } catch (error) {
    hasError.value = true
    message.value = apiErrorMessage(error, 'Password tidak dapat disimpan.')
  } finally {
    loading.value = false
  }
}

async function goBack() {
  if (authState.user?.must_change_password) {
    await logoutEmployee()
    await router.replace('/login')
    return
  }

  router.back()
}
</script>

<style scoped>
.password-page {
  --background: var(--hris-bg);
}

.password-shell {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-width: 440px;
  margin: 0 auto;
}

.heading p {
  margin: 0;
  color: var(--hris-text-secondary);
  font-size: 14px;
  line-height: 1.5;
}

.password-panel {
  padding: 18px;
  border: 1px solid var(--hris-border);
  border-radius: 14px;
  background: var(--hris-surface);
  box-shadow: var(--hris-shadow-sm);
}

.field {
  --min-height: 52px;
  --background: var(--hris-input-bg);
  --color: var(--hris-text-dark);
  --border-radius: 10px;
  --padding-start: 12px;
  --inner-padding-end: 12px;
  margin-top: 12px;
  border: 1px solid var(--hris-input-border);
  border-radius: 10px;
}

.field ion-input {
  --color: var(--hris-text-dark);
  --placeholder-color: var(--hris-input-placeholder);
  --placeholder-opacity: 1;
  color: var(--hris-text-dark);
  font-size: 14px;
}

.field:first-child {
  margin-top: 0;
}

.feedback {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--hris-status-success-bg);
  color: var(--hris-status-success-text);
  font-size: 13px;
  line-height: 1.45;
}

.feedback.danger {
  background: var(--hris-status-danger-bg);
  color: var(--hris-status-danger-text);
}

.submit-button {
  margin-top: 16px;
  min-height: 46px;
  --border-radius: 10px;
  --background: var(--hris-primary-button-bg);
  --background-activated: var(--hris-primary-button-bg-active);
  --box-shadow: none;
  font-size: 14px;
  font-weight: 600;
  text-transform: none;
}
</style>
