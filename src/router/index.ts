import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import TabsPage from '../views/TabsPage.vue'
import { authState, restoreSession } from '@/services/auth'
import { showAppAlert } from '@/services/alerts'
import { getStaffDashboard } from '@/services/staff'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    redirect: '/tabs/home'
  },
  {
    path: '/login',
    component: () => import('@/views/LoginPage.vue'),
    meta: { guestOnly: true }
  },
  {
    path: '/change-password',
    component: () => import('@/views/ChangePasswordPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/forgot-password',
    component: () => import('@/views/ForgotPasswordPage.vue'),
    meta: { guestOnly: true }
  },
  {
    path: '/notifications',
    component: () => import('@/views/NotificationsPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/requests/leave',
    component: () => import('@/views/LeavePage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/requests/public-holiday',
    component: () => import('@/views/PublicHolidayPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/requests/extra-off',
    component: () => import('@/views/ExtraOffPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/requests/permission',
    component: () => import('@/views/PermissionPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/requests/overtime',
    component: () => import('@/views/OvertimePage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/team-schedules',
    component: () => import('@/views/TeamSchedulePage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/team-today',
    component: () => import('@/views/TeamTodayPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/team-attendances',
    component: () => import('@/views/TeamAttendancePage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/contracts',
    component: () => import('@/views/StaffContractsPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/payslips',
    component: () => import('@/views/PayslipsPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/overtime-history',
    component: () => import('@/views/OvertimeHistoryPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/team-approvals',
    component: () => import('@/views/ApprovalsPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/work-orders',
    component: () => import('@/views/WorkOrderPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/talent',
    component: () => import('@/views/StaffTalentPage.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/nova-chat',
    redirect: '/tabs/nova'
  },
  {
    path: '/guide',
    component: () => import('@/views/Tab4Page.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/tabs/',
    component: TabsPage,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/tabs/home'
      },
      {
        path: 'home',
        component: () => import('@/views/Tab1Page.vue')
      },
      {
        path: 'attendance',
        component: () => import('@/views/Tab2Page.vue')
      },
      {
        path: 'profile',
        component: () => import('@/views/Tab3Page.vue')
      },
      {
        path: 'nova',
        component: () => import('@/views/NovaChatPage.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

router.beforeEach(async (to) => {
  await restoreSession()

  if (to.meta.requiresAuth && !authState.user) {
    return '/login'
  }

  if (to.meta.requiresAuth && authState.user?.must_change_password && to.path !== '/change-password') {
    return '/change-password'
  }

  if (to.path === '/requests/overtime') {
    try {
      const dashboard = await getStaffDashboard({ force: true })
      if (!dashboard.supervisor_tools?.overtime) {
        void showAppAlert({
          header: 'Belum Ada Bawahan',
          message: 'Menu Pengajuan Lembur digunakan oleh atasan yang memiliki bawahan langsung.',
          type: 'warning',
        })

        return '/tabs/home'
      }
    } catch {
      return true
    }
  }

  if (to.meta.guestOnly && authState.user) {
    return authState.user.must_change_password ? '/change-password' : '/tabs/home'
  }

  return true
})

export default router
