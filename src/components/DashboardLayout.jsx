import { useState, useEffect, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Users, LogOut, ChevronLeft, Menu, CalendarDays, ClipboardList, LayoutDashboard, Bell, Megaphone, Tag, ShieldCheck, Ticket, ListChecks, UserCheck, ClipboardCheck, Home, MessageCircle, FileText } from 'lucide-react'
import { storage } from '../utils/storage'
import { authApi } from '../api/auth'
import { userApi } from '../api/user'
import { notificationApi } from '../api/notification'
import { announcementApi } from '../api/announcement'
import { messageApi } from '../api/message'

// Module-level cache — survives component remounts during navigation
let _cachedNotif = 0
let _cachedAnnounce = 0
let _cachedDots = {}

const ROLE_THEMES = {
  ADMIN: {
    accent: '#607B8A',
    accentRgb: '96 123 138',
    accentLightRgb: '128 153 166',
    accentDarkRgb: '77 98 112',
    bg: 'bg-gradient-to-br from-[#dfe4e8] via-[#d8dde2] to-[#cdd4da]',
    sidebar: 'bg-gradient-to-b from-ink-900 via-[#1e2730] to-[#182028]',
    topBar: 'bg-[#e3e8ec]/70',
    topBorder: 'border-[#607B8A]/20',
    activeNav: 'bg-[#607B8A]/10 text-[#607B8A]',
    activeIcon: 'text-[#607B8A]',
    hoverNav: 'hover:text-parchment-100 hover:bg-[#607B8A]/5',
    accentRing: 'ring-[#607B8A]',
    avatarBg: 'bg-[#607B8A]/10',
    avatarText: 'text-[#607B8A]',
  },
  ORGANIZER: {
    accent: '#4D8A84',
    accentRgb: '77 138 132',
    accentLightRgb: '109 168 162',
    accentDarkRgb: '61 110 106',
    bg: 'bg-gradient-to-br from-[#d8e4e2] via-[#d0dcd9] to-[#c4d4d0]',
    sidebar: 'bg-gradient-to-b from-ink-900 via-[#18282a] to-[#142224]',
    topBar: 'bg-[#dde8e6]/70',
    topBorder: 'border-[#4D8A84]/20',
    activeNav: 'bg-[#4D8A84]/10 text-[#4D8A84]',
    activeIcon: 'text-[#4D8A84]',
    hoverNav: 'hover:text-parchment-100 hover:bg-[#4D8A84]/5',
    accentRing: 'ring-[#4D8A84]',
    avatarBg: 'bg-[#4D8A84]/10',
    avatarText: 'text-[#4D8A84]',
  },
  STUDENT: {
    accent: '#8C7468',
    accentRgb: '140 116 104',
    accentLightRgb: '168 146 136',
    accentDarkRgb: '112 92 82',
    bg: 'bg-gradient-to-br from-[#e6e0dc] via-[#dfd8d4] to-[#d4ccc6]',
    sidebar: 'bg-gradient-to-b from-ink-900 via-[#2a221e] to-[#221c18]',
    topBar: 'bg-[#eae4e0]/70',
    topBorder: 'border-[#8C7468]/20',
    activeNav: 'bg-[#8C7468]/10 text-[#8C7468]',
    activeIcon: 'text-[#8C7468]',
    hoverNav: 'hover:text-parchment-100 hover:bg-[#8C7468]/5',
    accentRing: 'ring-[#8C7468]',
    avatarBg: 'bg-[#8C7468]/10',
    avatarText: 'text-[#8C7468]',
  },
}

const NAV_ITEMS = [
  { path: '/dashboard/home', label: '首页', icon: Home },
  { path: '/dashboard/activities', label: '活动广场', icon: CalendarDays },
  { path: '/dashboard/my-activities', label: '我的活动', icon: Ticket },
  { path: '/dashboard/announcements', label: '系统公告', icon: Megaphone },
  { path: '/dashboard/notifications', label: '消息通知', icon: Bell },
  { path: '/dashboard/friends', label: '好友', icon: Users, hideForRole: 'ADMIN' },
  { path: '/dashboard/messages', label: '私信', icon: MessageCircle, hideForRole: 'ADMIN' },
  { path: '/dashboard/activity-manage', label: '活动管理', icon: ClipboardList, role: 'ORGANIZER' },
  { path: '/dashboard/registration-review', label: '报名审核', icon: UserCheck, role: 'ORGANIZER' },
  { path: '/dashboard/checkin-manage', label: '签到管理', icon: ClipboardCheck, role: 'ORGANIZER' },
  { path: '/dashboard/organizer-stats', label: '数据看板', icon: LayoutDashboard, role: 'ORGANIZER' },
  { path: '/dashboard/audit', label: '活动审核', icon: ShieldCheck, role: 'ADMIN' },
  { path: '/dashboard/admin-activities', label: '活动管理', icon: ListChecks, role: 'ADMIN' },
  { path: '/dashboard/categories', label: '分类管理', icon: Tag, role: 'ADMIN' },
  { path: '/dashboard/users', label: '用户管理', icon: Users, role: 'ADMIN' },
  { path: '/dashboard/stats', label: '数据统计', icon: LayoutDashboard, role: 'ADMIN' },
  { path: '/dashboard/operation-logs', label: '操作日志', icon: FileText, role: 'ADMIN' },
  { path: '/dashboard/profile', label: '个人资料', icon: User },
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

  const [unreadNotif, _setUnreadNotif] = useState(_cachedNotif)
  const [unreadAnnounce, _setUnreadAnnounce] = useState(_cachedAnnounce)
  const [dotBadges, _setDotBadges] = useState(_cachedDots)

  const setUnreadNotif = (v) => _setUnreadNotif(prev => { const next = typeof v === 'function' ? v(prev) : v; _cachedNotif = next; return next })
  const setUnreadAnnounce = (v) => _setUnreadAnnounce(prev => { const next = typeof v === 'function' ? v(prev) : v; _cachedAnnounce = next; return next })
  const setDotBadges = (v) => _setDotBadges(prev => { const next = typeof v === 'function' ? v(prev) : v; _cachedDots = next; return next })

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
        setDotBadges(prev => {
          const next = { ...prev }
          if (b.pendingAudit) next['/dashboard/audit'] = true
          else delete next['/dashboard/audit']
          if (b.pendingRegistrations) next['/dashboard/registration-review'] = true
          else delete next['/dashboard/registration-review']
          if (b.unreadMessages > 0) next['/dashboard/messages'] = true
          else delete next['/dashboard/messages']
          if (b.pendingFriendRequests > 0) next['/dashboard/friends'] = true
          else delete next['/dashboard/friends']
          return next
        })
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

  const badgeMap = {}

  // Notifications & Announcements use dot-only badge, counts shown inside page filters
  useEffect(() => {
    setDotBadges(prev => {
      const wantNotif = unreadNotif > 0
      const wantAnnounce = unreadAnnounce > 0
      const hasNotif = !!prev['/dashboard/notifications']
      const hasAnnounce = !!prev['/dashboard/announcements']
      if (wantNotif === hasNotif && wantAnnounce === hasAnnounce) return prev
      const next = { ...prev }
      if (wantNotif) next['/dashboard/notifications'] = true
      else delete next['/dashboard/notifications']
      if (wantAnnounce) next['/dashboard/announcements'] = true
      else delete next['/dashboard/announcements']
      return next
    })
  }, [unreadNotif, unreadAnnounce])

  const primaryRole = roles.includes('ADMIN') ? 'ADMIN' : roles.includes('ORGANIZER') ? 'ORGANIZER' : 'STUDENT'
  const theme = ROLE_THEMES[primaryRole]

  const visibleNav = NAV_ITEMS.filter(item => {
    if (item.role && !roles.includes(item.role)) return false
    if (item.hideForRole && roles.includes(item.hideForRole)) return false
    return true
  })

  const handleLogout = async () => {
    try { await authApi.logout() } catch (_) { }
    storage.clear()
    navigate('/login')
  }

  return (
    <div className={`min-h-screen ${theme.bg} flex`} style={{ '--accent': theme.accentRgb, '--accent-light': theme.accentLightRgb, '--accent-dark': theme.accentDarkRgb }}>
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
          flex flex-col ${theme.sidebar} h-screen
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
                <span>C<span style={{ color: theme.accent }}>H</span></span>
              ) : (
                <span>Campus<span style={{ color: theme.accent }}>Hub</span></span>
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
                  transition-colors duration-300
                  ${collapsed ? 'justify-center px-0 py-3' : 'px-3 py-2.5'}
                  ${active
                    ? theme.activeNav
                    : `text-parchment-400 ${theme.hoverNav}`
                  }
                `}
              >
                <div className="relative flex-shrink-0">
                  <Icon size={18} strokeWidth={1.5} />
                  {collapsed && (
                    <span className={`absolute -top-1.5 -right-1.5 w-[7px] h-[7px] rounded-full ring-2 ring-ink-900 transition-opacity duration-200 ${
                      dotBadges[item.path] ? 'bg-red-500 opacity-100' : 'opacity-0'
                    }`} />
                  )}
                </div>
                {!collapsed && (
                  <span className="flex items-center gap-1.5 text-[13px] font-sans tracking-wide flex-1">
                    <span className={`w-[6px] h-[6px] rounded-full flex-shrink-0 transition-opacity duration-200 ${
                      dotBadges[item.path] ? 'bg-red-500 opacity-100' : 'opacity-0'
                    }`} />
                    {item.label}
                  </span>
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
        <header className={`h-16 flex items-center justify-between px-6 lg:px-10 border-b ${theme.topBorder} ${theme.topBar} backdrop-blur-sm`}>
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
                <div className={`w-8 h-8 rounded-full bg-ink-900 flex items-center justify-center`}>
                  <span className={`text-[11px] font-sans ${theme.avatarText} font-medium`}>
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
