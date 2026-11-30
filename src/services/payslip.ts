import { apiRequest } from './api'
import { authState } from './auth'

export interface StaffPayslipItem {
  id: number
  periode_start: string | null
  periode_end: string | null
  period_label: string
  hari_kerja: number
  hadir: number
  released_at: string | null
  total_pendapatan: number | null
  total_potongan: number | null
  total_dibayarkan: number | null
  inquiries_count: number
}

export interface StaffPayslipTrendPoint {
  id: number
  period_label: string
  total_dibayarkan: number
  total_pendapatan: number
  total_potongan: number
}

export interface StaffPayslipsResponse {
  is_unlocked: boolean
  employee: {
    nik: string
    name: string
    position: string | null
    department: string | null
    pdf_password_hint: string
  }
  available_years: number[]
  selected_year: number | null
  payslips: StaffPayslipItem[]
  trend: StaffPayslipTrendPoint[]
}

export interface StaffPayslipVerifyResponse {
  requires_otp?: boolean
  challenge_token?: string
  channel?: string
  masked_destination?: string
  expires_in_seconds?: number
  unlock_token?: string
  expires_at?: string
  message?: string
}

export interface StaffPayslipInquiry {
  id: number
  category: string
  message: string
  status: string
  hr_response: string | null
  responded_at: string | null
  created_at: string | null
}

export interface StaffPayslipComponent {
  name: string
  amount: number
}

export interface StaffPayslipDetail {
  id: number
  periode_start: string | null
  periode_end: string | null
  period_label: string
  attendance: {
    hari_kerja: number
    hadir: number
    libur: number
    izin: number
    sakit_surat: number
    sakit_tanpa_surat: number
    tanpa_keterangan: number
    cuti_tahunan: number
    ph: number
    extra_off_days: number
  }
  totals: {
    total_pendapatan: number
    total_potongan: number
    total_dibayarkan: number
  }
  earnings: StaffPayslipComponent[]
  deductions: StaffPayslipComponent[]
  inquiries: StaffPayslipInquiry[]
  pdf_password_hint: string
}

export interface StaffPayslipPdfResponse {
  filename: string
  mime_type: string
  content_base64: string
  pdf_password_hint: string
}

function unlockHeaders(unlockToken?: string): Record<string, string> | undefined {
  return unlockToken ? { 'X-Payslip-Unlock-Token': unlockToken } : undefined
}

export function getStaffPayslips(year?: string, unlockToken?: string) {
  const query = year ? `?year=${encodeURIComponent(year)}` : ''

  return apiRequest<StaffPayslipsResponse>(`/staff/payslips${query}`, {
    token: authState.token,
    headers: unlockHeaders(unlockToken),
  })
}

export function verifyStaffPayslipAccess(password: string) {
  return apiRequest<StaffPayslipVerifyResponse>('/staff/payslips/verify', {
    method: 'POST',
    token: authState.token,
    body: { password },
  })
}

export function verifyStaffPayslipOtp(challengeToken: string, otp: string) {
  return apiRequest<StaffPayslipVerifyResponse>('/staff/payslips/verify-otp', {
    method: 'POST',
    token: authState.token,
    body: {
      challenge_token: challengeToken,
      otp,
    },
  })
}

export function lockStaffPayslipAccess(unlockToken?: string) {
  return apiRequest<{ message: string }>('/staff/payslips/lock', {
    method: 'POST',
    token: authState.token,
    headers: unlockHeaders(unlockToken),
    body: {},
  })
}

export function getStaffPayslipDetail(id: number, unlockToken: string) {
  return apiRequest<StaffPayslipDetail>(`/staff/payslips/${id}`, {
    token: authState.token,
    headers: unlockHeaders(unlockToken),
  })
}

export function downloadStaffPayslipPdf(id: number, unlockToken: string) {
  return apiRequest<StaffPayslipPdfResponse>(`/staff/payslips/${id}/pdf`, {
    token: authState.token,
    headers: unlockHeaders(unlockToken),
  })
}

export function createStaffPayslipInquiry(id: number, payload: { category: string; message: string }) {
  return apiRequest<{ message: string; data: StaffPayslipInquiry }>(`/staff/payslips/${id}/inquiries`, {
    method: 'POST',
    token: authState.token,
    body: payload,
  })
}
