import { useState, useEffect, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Users, LogOut, ChevronLeft, Menu, CalendarDays, ClipboardList, LayoutDashboard, Bell, Megaphone, Tag, ShieldCheck, Ticket, ListChecks, UserCheck, ClipboardCheck } from 'lucide-react'
import { storage } from '../utils/storage'
import { authApi } from '../api/auth'
import { userApi } from '../api/user'
import { notificationApi } from '../api/notification'
import { announcementApi } from '../api/announcement'

const NAV_ITEMS = [
  { path: '/dashboard/profile', label: '个人资料', icon: User },
  { path: '/dashboard/activities', label: '活动广场', icon: CalendarDays },
  { path: '/dashboard/my-activities', label: '我的活动', icon: Ticket },
  { path: '/dashboard/announcements', label: '系统公告', icon: Megaphone },
  { path: '/dashboard/notifications', label: '消息通知', icon: Bell },
  { path: '/dashboard/activity-manage', label: '活动管理', icon: ClipboardList, role: 'ORGANIZER' },
  { path: '/dashboard/registration-review', label: '报名审核', icon: UserCheck, role: 'ORGANIZER' },
  { path: '/dashboard/checkin-manage', label: '签到管理', icon: ClipboardCheck, role: 'ORGANIZER' },
  { path: '/dashboard/organizer-stats', label: '数据看板', icon: LayoutDashboard, role: 'ORGANIZER' },
  { path: '/dashboard/audit', label: '活动审核', icon: ShieldCheck, role: 'ADMIN' },
  { path: '/dashboard/admin-activities', label: '活动管理', icon: ListChecks, role: 'ADMIN' },
  { path: '/dashboard/categories', label: '分类管理', icon: Tag, role: 'ADMIN' },
  { path: '/dashboard/users', label: '用户管理', icon: Users, role: 'ADMIN' },
  { path: '/dashboard/stats', label: '数据统计', icon: LayoutDashboard, role: 'ADMIN' },
]

export default function DashboardLayout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [user, setUser] = useState(() => storage.getUser())
  const roles = user?.roles || []

  useEffect(() => {
    const syncUser = () => setUser(storage.getUser())
    window.addEventListener('storage:user', syncUser)
    // 挂载时从服务器拉取最新头像和昵称（LoginResponse 不含 avatar）
    userApi.getProfile().then(({ data: res }) => {
      if (res.code === 200) {
        const u = storage.getUser()
        if (u) {
          u.avatar = res.data.avatar
          u.nickname = res.data.nickname
          storage.setUser(u)
          setUser({ ...u })
        }
      }
    }).catch(() => {})
    return () => window.removeEventListener('storage:user', syncUser)
  }, [])
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const [unreadNotif, setUnreadNotif] = useState(0)
  const [unreadAnnounce, setUnreadAnnounce] = useState(0)
  const [dotBadges, setDotBadges] = useState({})

  const fetchUnreadCounts = useCallback(async () => {
    try {
      const [nRes, aRes, bRes] = await Promise.all([
        notificationApi.unreadCount(),
        announcementApi.unreadCount(),
        notificationApi.badges(),
      ])
      if (nRes.data?.code === 200) {
        const d = nRes.data.data
        setUnreadNotif(typeof d === 'number' ? d : (d?.unreadCount || 0))
      }
      if (aRes.data?.code === 200) {
        const d = aRes.data.data
        setUnreadAnnounce(typeof d === 'number' ? d : (d?.unreadCount || 0))
      }
      if (bRes.data?.code === 200) {
        const b = bRes.data.data || {}
        const dots = {}
        if (b.pendingAudit) dots['/dashboard/audit'] = true
        if (b.pendingRegistrations) dots['/dashboard/registration-review'] = true
        setDotBadges(dots)
      }
    } catch (e) { /* ignore */ }
  }, [])

  useEffect(() => {
    fetchUnreadCounts()
    const timer = setInterval(fetchUnreadCounts, 30000)

    const handleBadgeUpdate = (e) => {
      const { type, delta, value } = e.detail || {}
      if (type === 'notification') {
        if (value !== undefined) setUnreadNotif(Math.max(0, value))
        else if (delta) setUnreadNotif(prev => Math.max(0, prev + delta))
      } else if (type === 'announcement') {
        if (value !== undefined) setUnreadAnnounce(Math.max(0, value))
        else if (delta) setUnreadAnnounce(prev => Math.max(0, prev + delta))
      } else if (type === 'dot') {
        const { path, show } = e.detail
        setDotBadges(prev => {
          const next = { ...prev }
          if (show) next[path] = true
          else delete next[path]
          return next
        })
      }
    }
    window.addEventListener('badge:update', handleBadgeUpdate)

    return () => {
      clearInterval(timer)
      window.removeEventListener('badge:update', handleBadgeUpdate)
    }
  }, [fetchUnreadCounts])

  const badgeMap = {
    '/dashboard/announcements': unreadAnnounce,
  }

  // Notifications uses dot-only badge (no count), count is shown inside page sidebar filter
  useEffect(() => {
    setDotBadges(prev => {
      const next = { ...prev }
      if (unreadNotif > 0) next['/dashboard/notifications'] = true
      else delete next['/dashboard/notifications']
      return next
    })
  }, [unreadNotif])

  const visibleNav = NAV_ITEMS.filter(item => !item.role || roles.includes(item.role))

  const handleLogout = async () => {
    try { await authApi.logout() } catch (_) { }
    storage.clear()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-parchment-200 flex">
      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink-900/30 z-40 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:sticky inset-y-0 left-0 z-50 top-0
          flex flex-col bg-ink-900 h-screen
          transition-all duration-500 ease-[cubic-bezier(0.25,0.46,0.45,0.94)]
          ${collapsed ? 'w-[72px]' : 'w-[220px]'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Brand */}
        <div className={`h-16 flex items-center border-b border-ink-800 ${collapsed ? 'justify-center px-0' : 'px-6'}`}>
          <Link to="/dashboard/profile" className="flex items-center gap-2 overflow-hidden">
            <h1 className="font-display text-xl font-medium text-parchment-100 tracking-tight whitespace-nowrap">
              {collapsed ? (
                <span>C<span className="text-bronze">H</span></span>
              ) : (
                <span>Campus<span className="text-bronze">Hub</span></span>
              )}
            </h1>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-6 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={`
                  group flex items-center gap-3 mx-3 mb-1 rounded-sm
                  transition-all duration-300
                  ${collapsed ? 'justify-center px-0 py-3' : 'px-3 py-2.5'}
                  ${active
                    ? 'bg-bronze/10 text-bronze'
                    : 'text-parchment-400 hover:text-parchment-100 hover:bg-ink-800'
                  }
                `}
              >
                <div className="relative flex-shrink-0">
                  <Icon size={18} strokeWidth={1.5} />
                  {(badgeMap[item.path] || 0) > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-[8px] h-[8px] bg-red-500 rounded-full ring-2 ring-ink-900" />
                  )}
                  {dotBadges[item.path] && !(badgeMap[item.path] > 0) && (
                    <span className="absolute -top-1.5 -right-1.5 w-[8px] h-[8px] bg-red-500 rounded-full ring-2 ring-ink-900" />
                  )}
                </div>
                {!collapsed && (
                  <span className="text-[13px] font-sans tracking-wide flex-1">{item.label}</span>
                )}
                {!collapsed && (badgeMap[item.path] || 0) > 0 && (
                  <span className="ml-auto min-w-[18px] h-[18px] flex items-center justify-center text-[10px] font-sans font-medium text-white bg-red-500 rounded-full px-1">
                    {badgeMap[item.path] > 99 ? '99+' : badgeMap[item.path]}
                  </span>
                )}
                {!collapsed && dotBadges[item.path] && !(badgeMap[item.path] > 0) && (
                  <span className="ml-auto w-[7px] h-[7px] bg-red-500 rounded-full" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Bottom */}
        <div className="border-t border-ink-800 flex-shrink-0">
          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex w-full items-center justify-center py-3 text-parchment-500 hover:text-parchment-200 transition-colors"
          >
            <ChevronLeft
              size={16}
              className={`transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-3 py-3.5 border-t border-ink-800
              text-parchment-500 hover:text-red-400 transition-colors duration-300
              ${collapsed ? 'justify-center px-0' : 'px-6'}
            `}
          >
            <LogOut size={16} strokeWidth={1.5} />
            {!collapsed && <span className="text-[13px] font-sans">退出登录</span>}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 flex items-center justify-between px-6 lg:px-10 border-b border-parchment-300/60 bg-parchment-50/50 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden text-ink-600 hover:text-ink-900 transition-colors"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:block">
              <p className="text-[11px] font-sans text-ink-400 tracking-widest uppercase">
                {visibleNav.find(n => n.path === location.pathname)?.label || '概览'}
              </p>
            </div>
          </div>

          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-3 cursor-pointer"
            >
              <div className="text-right">
                <p className="text-[13px] font-sans text-ink-700 font-medium">
                  {user?.nickname || user?.username || '用户'}
                </p>
                <p className="text-[11px] font-sans text-ink-400">
                  {roles.includes('ADMIN') ? '管理员' : roles.includes('ORGANIZER') ? '组织者' : '学生'}
                </p>
              </div>
              {user?.avatar ? (
                <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-ink-900 flex items-center justify-center">
                  <span className="text-[11px] font-sans text-bronze font-medium">
                    {(user?.nickname || user?.username || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </button>

            {/* User dropdown */}
            <AnimatePresence>
              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-[55]" onClick={() => setUserMenuOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 top-full mt-2 w-44 bg-parchment-50 border border-parchment-300/60 shadow-lg z-[56] py-1"
                  >
                    <Link
                      to="/dashboard/profile"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-sans text-ink-600 hover:text-ink-900 hover:bg-parchment-100 transition-colors"
                    >
                      <User size={14} strokeWidth={1.5} />
                      个人资料
                    </Link>
                    <div className="mx-3 h-px bg-parchment-300/50" />
                    <button
                      onClick={() => { setUserMenuOpen(false); handleLogout() }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[13px] font-sans text-ink-500 hover:text-red-500 hover:bg-red-50/50 transition-colors"
                    >
                      <LogOut size={14} strokeWidth={1.5} />
                      退出登录
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-10">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
