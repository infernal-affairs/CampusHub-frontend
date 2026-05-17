import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import Profile from './pages/Profile'
import UserManagement from './pages/UserManagement'
import ActivityList from './pages/ActivityList'
import ActivityDetail from './pages/ActivityDetail'
import MyActivities from './pages/MyActivities'
import ActivityManagement from './pages/ActivityManagement'
import AdminAudit from './pages/AdminAudit'
import CategoryManagement from './pages/CategoryManagement'
import Announcements from './pages/Announcements'
import Notifications from './pages/Notifications'
import AdminDashboard from './pages/AdminDashboard'
import AdminActivityManagement from './pages/AdminActivityManagement'
import RegistrationReview from './pages/RegistrationReview'
import CheckinManagement from './pages/CheckinManagement'
import OrganizerDashboard from './pages/OrganizerDashboard'
import Home from './pages/Home'
import AdminHome from './pages/AdminHome'
import Messages from './pages/Messages'
import Friends from './pages/Friends'
import OperationLogs from './pages/OperationLogs'
import { storage } from './utils/storage'

function RequireAuth({ children }) {
  const token = storage.getToken()
  if (!token) return <Navigate to="/login" replace />
  return children
}

function RequireRole({ children, role }) {
  const user = storage.getUser()
  if (!user?.roles?.includes(role)) return <Navigate to="/dashboard/home" replace />
  return children
}

function DashboardRedirect() {
  const user = storage.getUser()
  if (user?.roles?.includes('ADMIN')) return <Navigate to="/dashboard/admin-home" replace />
  return <Navigate to="/dashboard/home" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="grain-overlay" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/dashboard/home" element={<RequireAuth><Home /></RequireAuth>} />
        <Route path="/dashboard/admin-home" element={<RequireAuth><RequireRole role="ADMIN"><AdminHome /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/dashboard/activities" element={<RequireAuth><ActivityList /></RequireAuth>} />
        <Route path="/dashboard/activities/:id" element={<RequireAuth><ActivityDetail /></RequireAuth>} />
        <Route path="/dashboard/my-activities" element={<RequireAuth><MyActivities /></RequireAuth>} />
        <Route path="/dashboard/announcements" element={<RequireAuth><Announcements /></RequireAuth>} />
        <Route path="/dashboard/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
        <Route path="/dashboard/messages" element={<RequireAuth><Messages /></RequireAuth>} />
        <Route path="/dashboard/friends" element={<RequireAuth><Friends /></RequireAuth>} />

        <Route path="/dashboard/activity-manage" element={<RequireAuth><RequireRole role="ORGANIZER"><ActivityManagement /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/registration-review" element={<RequireAuth><RequireRole role="ORGANIZER"><RegistrationReview /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/checkin-manage" element={<RequireAuth><RequireRole role="ORGANIZER"><CheckinManagement /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/organizer-stats" element={<RequireAuth><RequireRole role="ORGANIZER"><OrganizerDashboard /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/audit" element={<RequireAuth><RequireRole role="ADMIN"><AdminAudit /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/admin-activities" element={<RequireAuth><RequireRole role="ADMIN"><AdminActivityManagement /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/categories" element={<RequireAuth><RequireRole role="ADMIN"><CategoryManagement /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/users" element={<RequireAuth><RequireRole role="ADMIN"><UserManagement /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/stats" element={<RequireAuth><RequireRole role="ADMIN"><AdminDashboard /></RequireRole></RequireAuth>} />
        <Route path="/dashboard/operation-logs" element={<RequireAuth><RequireRole role="ADMIN"><OperationLogs /></RequireRole></RequireAuth>} />

        <Route path="/dashboard" element={<RequireAuth><DashboardRedirect /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
