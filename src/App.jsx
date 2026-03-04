import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import Profile from './pages/Profile'
import UserManagement from './pages/UserManagement'
import { storage } from './utils/storage'

function RequireAuth({ children }) {
  const token = storage.getToken()
  if (!token) return <Navigate to="/login" replace />
  return children
}

function RequireRole({ children, role }) {
  const user = storage.getUser()
  if (!user?.roles?.includes(role)) return <Navigate to="/dashboard/profile" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="grain-overlay" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route path="/dashboard/profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="/dashboard/users" element={<RequireAuth><RequireRole role="ADMIN"><UserManagement /></RequireRole></RequireAuth>} />

        <Route path="/dashboard" element={<Navigate to="/dashboard/profile" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
