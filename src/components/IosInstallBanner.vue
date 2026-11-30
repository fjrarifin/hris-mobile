<template>
  <transition name="ios-banner-fade">
    <aside v-if="visible" class="ios-install-banner" role="region" aria-label="Pasang HRIS di iPhone">
      <div class="ios-install-row">
        <img src="/app-icon.png" alt="HRIS" class="ios-install-icon" />
        <div class="ios-install-copy">
          <strong>Pasang HRIS di iPhone</strong>
          <p>
            Ketuk ikon <strong>Bagikan (↑)</strong> di Safari lalu pilih
            <strong>Tambah ke Layar Utama</strong> agar tampil penuh &amp; menerima notifikasi.
          </p>
        </div>
        <button type="button" class="ios-install-close" aria-label="Tutup panduan" @click="dismiss">
          ✕
        </button>
      </div>
    </aside>
  </transition>
</template>

<script setup lang="ts">
import { Capacitor } from '@capacitor/core'
import { onMounted, ref } from 'vue'

const DISMISS_KEY = 'hris_ios_pwa_banner_dismissed_at'
const DISMISS_DAYS = 7
const visible = ref(false)

function isIosSafariBrowser(): boolean {
  if (typeof window === 'undefined' || Capacitor.isNativePlatform()) return false
  const ua = window.navigator.userAgent || ''
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  if (!isIos) return false

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  return !isStandalone
}

function dismiss() {
  visible.value = false
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch {
    // Ignore storage errors in private browsing.
  }
}

onMounted(() => {
  if (!isIosSafariBrowser()) return
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0)
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_DAYS * 86400000) {
      return
    }
  } catch {
    // Ignore storage errors.
  }
  visible.value = true
})
</script>

<style scoped>
.ios-install-banner {
  position: fixed;
  left: 12px;
  right: 12px;
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  z-index: 9999;
  border-radius: 16px;
  background: #0f2557;
  color: #ffffff;
  border: 1px solid rgba(147, 197, 253, 0.28);
  box-shadow: 0 12px 30px rgba(7, 17, 43, 0.35);
  padding: 12px 14px;
}

.ios-install-row {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}

.ios-install-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  flex-shrink: 0;
  object-fit: cover;
  background: rgba(255, 255, 255, 0.12);
}

.ios-install-copy {
  flex: 1;
  min-width: 0;
}

.ios-install-copy strong {
  display: block;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
}

.ios-install-copy p {
  margin: 3px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: rgba(219, 234, 254, 0.92);
}

.ios-install-close {
  flex-shrink: 0;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  border: 0;
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.ios-banner-fade-enter-active,
.ios-banner-fade-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}

.ios-banner-fade-enter-from,
.ios-banner-fade-leave-to {
  opacity: 0;
  transform: translateY(10px);
}
</style>
