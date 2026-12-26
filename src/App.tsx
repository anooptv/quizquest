import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import MarketingLayout from '@/components/layout/MarketingLayout'
import { GuestOnly, RequireAuth } from '@/components/AuthGuard'
import { AuthProvider } from '@/lib/auth'
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import ParentDashboard from '@/pages/ParentDashboard'
import ChildDashboard from '@/pages/ChildDashboard'
import ChildrenPage from '@/pages/ChildrenPage'
import ProfilePage from '@/pages/ProfilePage'
import QuizzesPage from '@/pages/QuizzesPage'
import QuizEditorPage from '@/pages/QuizEditorPage'
import AdminUsersPage from '@/pages/AdminUsersPage'
import AdminChildrenPage from '@/pages/AdminChildrenPage'
import NotFoundPage from '@/pages/NotFoundPage'

/**
 * Keeps scroll behaviour correct across routes:
 *  - top of page on normal navigation
 *  - smooth scroll to #hash anchor (e.g. /#features) on the landing page
 */
function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const id = hash.replace('#', '')
      // Wait one frame so the landing page sections exist in the DOM.
      requestAnimationFrame(() => {
        const el = document.getElementById(id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else {
          window.scrollTo(0, 0)
        }
      })
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}

export default function App() {
  return (
    <AuthProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <ScrollManager />
      <Routes>
        <Route element={<MarketingLayout />}>
          <Route path="/" element={<LandingPage />} />
        </Route>
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />
        {/* Parents (and superadmins) */}
        <Route
          path="/parent"
          element={
            <RequireAuth>
              <ParentDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/parent/children"
          element={
            <RequireAuth>
              <ChildrenPage />
            </RequireAuth>
          }
        />
        <Route
          path="/parent/quizzes"
          element={
            <RequireAuth>
              <QuizzesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/parent/quizzes/:id"
          element={
            <RequireAuth>
              <QuizEditorPage />
            </RequireAuth>
          }
        />
        <Route
          path="/parent/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        {/* Child UI preview — never has its own login; parents/admins can look. */}
        <Route
          path="/child"
          element={
            <RequireAuth>
              <ChildDashboard />
            </RequireAuth>
          }
        />
        {/* Superadmin */}
        <Route
          path="/admin"
          element={
            <RequireAuth superadminOnly>
              <AdminUsersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/children"
          element={
            <RequireAuth superadminOnly>
              <AdminChildrenPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  )
}
