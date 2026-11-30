import { apiRequest } from './api'
import { authState } from './auth'
import { cachedApiRequest, invalidateCache, invalidateCachePrefix } from './cache'
import { getSelfAttendanceLogs } from './attendance'

export interface StaffDashboard {
  as_of_date: string
  employee: {
    nik: string
    name: string
    position: string | null
    department: string | null
    join_date: string | null
    photo_url: string | null
    is_birthday_today?: boolean
  }
  summary: {
    working_days: number
    attendance_days: number
    leave_balance: number
    public_holiday_balance: number
    extra_off_balance: number
  }
  attendance_period: {
    start: string
    end: string
  }
  has_subordinates: boolean
  supervisor_tools?: {
    team_schedules: boolean
    overtime: boolean
  }
  subordinates_today: StaffSubordinateToday[]
  pending_subordinate_approvals: unknown[]
  weekly_attendance: {
    start_date: string
    end_date: string
    total_duration: string
    days: Array<{
      date: string
      scan_in: string | null
      scan_out: string | null
      status: string
      duration: string
    }>
  }
}

export interface StaffSubordinateToday {
  nik: string
  name: string
  position: string | null
  department: string | null
  unit: string | null
  scan_in: string | null
  scan_out: string | null
  attendance_status: string
  attendance_status_label: string | null
  schedule_code: string | null
  schedule_label: string | null
  status_actions?: Array<{
    key: string
    type: string
    label: string
  }>
}

export interface StaffContract {
  id: number
  contract_number: number
  contract_type: string
  start_date: string | null
  end_date: string | null
  status: string
  state: 'active' | 'upcoming' | 'history'
  remaining_days: number | null
  description: string | null
  has_document: boolean
}

export interface StaffContractsResponse {
  as_of_date: string
  employee: {
    nik: string
    name: string
  }
  own_contracts: StaffContract[]
  team_contracts: Array<{
    employee: {
      nik: string
      name: string
      position: string | null
      department: string | null
      unit: string | null
    }
    contract: StaffContract
  }>
}

export interface StaffContractPdfPreview {
  filename: string
  mime_type: string
  content_base64: string
}

export interface StaffProfile {
  user: {
    id: number | null
    name: string
    username: string
    email: string | null
    photo_url: string | null
    photo_changed_at?: string | null
    photo_change_available_at?: string | null
    photo_change_available_label?: string | null
    can_change_photo?: boolean
    email_updated_at?: string | null
    phone_updated_at?: string | null
    can_change_email?: boolean
    can_change_phone?: boolean
  }
  employee: {
    nik: string
    nama_karyawan?: string | null
    name?: string | null
    jabatan?: string | null
    posisi?: string | null
    departement?: string | null
    divisi?: string | null
    unit?: string | null
    nama_atasan_langsung?: string | null
    atasan_tidak_langsung?: string | null
    no_hp?: string | null
    email?: string | null
    tempat_lahir?: string | null
    tanggal_lahir?: string | null
    jenis_kelamin?: string | null
    golongan_darah?: string | null
    alamat?: string | null
    status_pernikahan?: string | null
    status_pajak?: string | null
    agama?: string | null
    kewarganegaraan?: string | null
    pendidikan_terakhir?: string | null
    nama_institusi?: string | null
    jurusan?: string | null
    nama_pasangan?: string | null
    jumlah_anak?: number | string | null
    nama_anak_1?: string | null
    nama_anak_2?: string | null
    nama_anak_3?: string | null
    nama_ayah?: string | null
    nama_ibu?: string | null
    kontak_darurat_nama?: string | null
    kontak_darurat_hubungan?: string | null
    kontak_darurat_no_hp?: string | null
    account_name?: string | null
    bank?: string | null
    no_rekening?: string | null
    no_npwp?: string | null
    npwp?: boolean | null
    no_bpjs?: string | null
    bpjs?: boolean | null
    join_date?: string | null
    photo_url?: string | null
  }
  editable?: boolean
}

export interface StaffEmployeeSearchResult {
  nik: string
  name: string
  position: string | null
  department: string | null
  unit: string | null
  status: string | null
}

export interface StaffProfileContactResponse {
  message: string
  user: {
    email?: string | null
    phone_updated_at?: string | null
    can_change_phone?: boolean
  }
  employee: {
    email?: string | null
    no_hp: string | null
  }
}

export interface StaffProfilePhotoResponse {
  message: string
  photo_url: string | null
  photo_changed_at: string | null
  photo_change_available_at: string | null
  photo_change_available_label: string | null
  can_change_photo: boolean
}

export interface StaffAttendanceRecord {
  date: string
  scan_in: string | null
  scan_out: string | null
  total_scans: number
  is_complete: boolean
  status?: string
  status_label?: string
  attendance_source?: string
  has_scan?: boolean
  schedule_code?: string | null
  schedule_label?: string | null
  schedule_start_time?: string | null
  schedule_end_time?: string | null
  is_corrected?: boolean
  correction_notes?: string | null
}

export interface StaffAttendanceResponse {
  employee: {
    nik: string
    name: string
    pin: string | null
  }
  filters: {
    range?: string
    start_date: string
    end_date: string
  }
  summary: {
    attendance_days: number
    complete_days: number
    incomplete_days: number
  }
  records: StaffAttendanceRecord[]
  schedules?: StaffScheduleRecord[]
}

export interface StaffScheduleRecord {
  date: string
  schedule_code: string | null
  schedule_label: string | null
  schedule_start_time: string | null
  schedule_end_time: string | null
  is_workday: boolean | null
}

export interface StaffOvertimeHistoryPeriod {
  key: string
  start_date: string
  end_date: string
  label: string
}

export interface StaffOvertimeHistoryItem {
  id: number
  date: string | null
  period_label: string
  start_time: string
  end_time: string
  duration_minutes: number
  duration_label: string
  reason: string
  status: string
  status_group: string
  reject_reason: string | null
  requested_by: string
  manager_approved_at: string | null
  hr_approved_at: string | null
  created_at: string | null
}

export interface StaffOvertimeHistoryResponse {
  employee: {
    nik: string
    name: string
    position: string | null
    department: string | null
  }
  available_periods: StaffOvertimeHistoryPeriod[]
  summary: {
    total_requests: number
    approved_count: number
    approved_hours: number
    approved_duration_label: string
    pending_count: number
    rejected_count: number
  }
  items: StaffOvertimeHistoryItem[]
}

const TTL = {
  dashboard: 2 * 60 * 1000,
  attendance: 5 * 60 * 1000,
  profile: 24 * 60 * 60 * 1000,
  contracts: 5 * 60 * 1000,
}

export async function getStaffDashboard(options: { force?: boolean } = {}) {
  const dashboard = await cachedApiRequest<StaffDashboard>('staff-dashboard', '/staff/dashboard', {
    ttlMs: TTL.dashboard,
    force: options.force,
  })

  if (dashboard && dashboard.weekly_attendance && dashboard.weekly_attendance.days) {
    const localLogs = getSelfAttendanceLogs()

    const oldPresentDays = dashboard.weekly_attendance.days.filter(d => d.scan_in !== null).length

    dashboard.weekly_attendance.days = dashboard.weekly_attendance.days.map((day) => {
      const dayLogs = localLogs.filter((log) => log.date === day.date)
      if (dayLogs.length > 0) {
        dayLogs.sort((a, b) => a.time.localeCompare(b.time))

        const localScanIn = dayLogs[0].time
        const localScanOut = dayLogs.length > 1 ? dayLogs[dayLogs.length - 1].time : null

        const scan_in = day.scan_in || localScanIn
        const scan_out = day.scan_out || localScanOut

        let status = day.status
        if (!scan_in && scan_out) {
          status = 'missing_in'
        } else if (scan_in && scan_out) {
          const [hour, min] = scan_in.split(':').map(Number)
          status = hour > 8 || (hour === 8 && min > 0) ? 'late_completed' : 'completed'
        } else if (scan_in) {
          status = 'working'
        }

        return {
          ...day,
          scan_in,
          scan_out,
          status,
        }
      }
      return day
    })

    const newPresentDays = dashboard.weekly_attendance.days.filter(d => d.scan_in !== null).length
    const diff = newPresentDays - oldPresentDays
    if (diff > 0 && dashboard.summary) {
      dashboard.summary.attendance_days += diff
    }
  }

  return dashboard
}

export function getStaffAttendance(
  startDate: string,
  endDate: string,
  options: { force?: boolean; range?: string } = {},
) {
  const params = new URLSearchParams()

  if (options.range && options.range !== 'custom') {
    params.set('range', options.range)
  } else {
    params.set('start_date', startDate)
    params.set('end_date', endDate)
  }

  return cachedApiRequest<StaffAttendanceResponse>(
    `staff-attendance:${options.range || 'custom'}:${startDate}:${endDate}`,
    `/staff/attendance?${params.toString()}`,
    {
      ttlMs: TTL.attendance,
      force: options.force,
    },
  )
}

export function getStaffProfile(options: { force?: boolean } = {}) {
  return cachedApiRequest<StaffProfile>('staff-profile', '/staff/profile', {
    ttlMs: TTL.profile,
    force: options.force,
  })
}

export function getStaffContracts(options: { force?: boolean } = {}) {
  return cachedApiRequest<StaffContractsResponse>('staff-contracts', '/staff/contracts', {
    ttlMs: TTL.contracts,
    force: options.force,
  })
}

export function getStaffContractPdfPreview(contractId: number) {
  return apiRequest<StaffContractPdfPreview>(`/staff/contracts/${contractId}/pdf-preview`, {
    token: authState.token,
  })
}

export function getStaffOvertimeHistory(
  params: { period_start?: string; period_end?: string; status?: string; search?: string } = {},
) {
  const query = new URLSearchParams()
  if (params.period_start) query.set('period_start', params.period_start)
  if (params.period_end) query.set('period_end', params.period_end)
  if (params.status) query.set('status', params.status)
  if (params.search) query.set('search', params.search)
  const suffix = query.toString() ? `?${query.toString()}` : ''

  return apiRequest<StaffOvertimeHistoryResponse>(`/staff/overtime-history${suffix}`, {
    token: authState.token,
  })
}

export function searchStaffEmployees(query: string) {
  const params = new URLSearchParams({ q: query })

  return apiRequest<{ records: StaffEmployeeSearchResult[] }>(`/staff/employees/search?${params.toString()}`, {
    token: authState.token,
  })
}

export function getStaffEmployeeProfile(nik: string, options: { force?: boolean } = {}) {
  return cachedApiRequest<StaffProfile>(`staff-employee-profile:${nik}`, `/staff/employees/${encodeURIComponent(nik)}/profile`, {
    ttlMs: TTL.profile,
    force: options.force,
  })
}

export function requestStaffProfilePhoneOtp(noHp: string) {
  return apiRequest<{ message: string; expires_in: number }>('/staff/profile/contact/phone-otp', {
    method: 'POST',
    token: authState.token,
    body: { no_hp: noHp },
  })
}

export interface StaffGateQrUsageLog {
  id: number
  user_id?: number | null
  nik?: string | null
  employee_name?: string | null
  reason: string
  used_at?: string | null
  created_at?: string | null
}

export interface StaffGateQrUsageResponse {
  data: StaffGateQrUsageLog[]
  current_page: number
  last_page: number
  total: number
  per_page: number
}

export interface StaffTeamAttendanceEmployee {
  nik: string
  name: string
  position?: string | null
  department?: string | null
}

export interface StaffTeamAttendanceRecord {
  date: string
  nik: string
  name: string
  position?: string | null
  department?: string | null
  relationship?: string | null
  scan_in: string | null
  scan_out: string | null
  duration: string
  status_code: string
  status_label: string
  is_late: boolean
  needs_attention: boolean
  has_incomplete_scan: boolean
}

export interface StaffTeamAttendanceResponse {
  supervisor?: {
    nik: string
    name: string
    position: string
  }
  employees: StaffTeamAttendanceEmployee[]
  summary: {
    total_employees: number
    total_days_tracked: number
    present_count: number
    late_count: number
    leave_permission_count: number
    alpha_count: number
  }
  records: StaffTeamAttendanceRecord[]
  pagination: {
    current_page: number
    per_page: number
    total: number
    last_page: number
  }
}

export function getStaffTeamAttendances(params: {
  start_date?: string
  end_date?: string
  employee_nik?: string
  status_filter?: string
  q?: string
  page?: number
  per_page?: number
} = {}) {
  const query = new URLSearchParams()
  if (params.start_date) query.set('start_date', params.start_date)
  if (params.end_date) query.set('end_date', params.end_date)
  if (params.employee_nik) query.set('employee_nik', params.employee_nik)
  if (params.status_filter && params.status_filter !== 'all') query.set('status_filter', params.status_filter)
  if (params.q) query.set('q', params.q)
  if (params.page) query.set('page', String(params.page))
  if (params.per_page) query.set('per_page', String(params.per_page))
  const suffix = query.toString() ? `?${query.toString()}` : ''

  return apiRequest<StaffTeamAttendanceResponse>(`/staff/team-attendances${suffix}`, {
    method: 'GET',
    token: authState.token,
  })
}

export function getStaffGateQrUsages(page = 1, perPage = 15) {
  return apiRequest<StaffGateQrUsageResponse>(`/staff/profile/gate-qr-usage?page=${page}&per_page=${perPage}`, {
    method: 'GET',
    token: authState.token,
  })
}

export function logStaffGateQrReason(reason: string) {
  return apiRequest<{ message: string; log_id: number }>('/staff/profile/gate-qr-usage', {
    method: 'POST',
    token: authState.token,
    body: { reason },
  })
}

export async function updateStaffProfileContact(payload: { email?: string; no_hp?: string; phone_otp?: string }) {
  const response = await apiRequest<StaffProfileContactResponse>('/staff/profile/contact', {
    method: 'PATCH',
    token: authState.token,
    body: payload,
  })

  invalidateCache(['staff-profile', 'staff-dashboard'])

  return response
}

export function updateStaffProfilePhoto(photo: File) {
  const body = new FormData()
  body.append('photo', photo)

  return apiRequest<StaffProfilePhotoResponse>('/staff/profile/photo', {
    method: 'POST',
    token: authState.token,
    body,
  }).then((response) => {
    invalidateCache(['staff-profile', 'staff-dashboard'])
    invalidateCachePrefix('staff-attendance:')

    return response
  })
}
