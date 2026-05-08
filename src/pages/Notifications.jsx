import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Bell, CheckCheck, Circle, Mail, MailOpen, X, Trash2, Inbox, Clock } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { notificationApi } from '../api/notification'

function formatDate(str) {
  if (!str) return '-'
  const d = new Date(str)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  return d.toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)
  const [actionLoading, setActionLoading] = useState('')
  const [viewNotif, setViewNotif] = useState(null)

  const fetchData = async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        notificationApi.list(),
        notificationApi.unreadCount(),
      ])
      if (listRes.data.code === 200) setNotifications(listRes.data.data || [])
      if (countRes.data.code === 200) {
        const d = countRes.data.data
        setUnreadCount(typeof d === 'number' ? d : (d?.unreadCount || 0))
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [])

  const emitBadge = (delta, value) => {
    window.dispatchEvent(new CustomEvent('badge:update', { detail: { type: 'notification', delta, value } }))
  }

  const handleMarkRead = async (id) => {
    setActionLoading(`read-${id}`)
    try {
      const { data: res } = await notificationApi.markRead(id)
      if (res.code === 200) {
        emitBadge(-1)
        fetchData()
      }
    } catch (e) { /* ignore */ }
    finally { setActionLoading('') }
  }

  const handleView = async (n) => {
    setViewNotif(n)
    if (!n.isRead) {
      try {
        await notificationApi.markRead(n.id)
        emitBadge(-1)
        fetchData()
      } catch (e) { /* ignore */ }
    }
  }

  const handleMarkAllRead = async () => {
    setActionLoading('all')
    try {
      const { data: res } = await notificationApi.markAllRead()
      if (res.code === 200) {
        emitBadge(undefined, 0)
        fetchData()
      }
    } catch (e) { /* ignore */ }
    finally { setActionLoading('') }
  }

  const handleDeleteAllRead = async () => {
    if (!window.confirm('确认删除所有已读消息？')) return
    setActionLoading('delete-read')
    try {
      const { data: res } = await notificationApi.deleteAllRead()
      if (res.code === 200) fetchData()
    } catch (e) { /* ignore */ }
    finally { setActionLoading('') }
  }

  const notifStats = useMemo(() => {
    const total = notifications.length
    const unread = notifications.filter(n => !n.isRead).length
    const read = total - unread
    return { total, unread, read }
  }, [notifications])

  const [readFilter, setReadFilter] = useState('ALL')
  const filteredNotifs = readFilter === 'ALL'
    ? notifications
    : readFilter === 'UNREAD'
      ? notifications.filter(n => !n.isRead)
      : notifications.filter(n => n.isRead)

  return (
    <DashboardLayout>
      <div>
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">消息通知</h2>
            <div className="mt-2 w-10 h-px bg-accent/40" />
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} disabled={actionLoading === 'all'}
                className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-parchment-300 text-ink-500 hover:border-accent hover:text-accent transition-all duration-300 disabled:opacity-40"
              >
                {actionLoading === 'all' ? <Loader2 size={13} className="animate-spin" /> : <CheckCheck size={13} />}
                全部已读
              </button>
            )}
            {notifications.some(n => n.isRead) && (
              <button onClick={handleDeleteAllRead} disabled={actionLoading === 'delete-read'}
                className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-red-200 text-red-400 hover:border-red-400 hover:text-red-600 transition-all duration-300 disabled:opacity-40"
              >
                {actionLoading === 'delete-read' ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                删除已读
              </button>
            )}
          </div>
        </div>

        {/* Two-column layout */}
        <div className="flex flex-col xl:flex-row gap-6">
          {/* Left: List */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 size={24} className="animate-spin text-accent" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
                <Bell size={32} className="mx-auto text-ink-300 mb-3" />
                <p className="text-[14px] font-sans text-ink-400">暂无通知消息</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredNotifs.map((n, idx) => (
                  <motion.div key={n.id}
                    initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.03 }}
                    className={`bg-parchment-50 border transition-all duration-300 cursor-pointer hover:shadow-sm ${
                      n.isRead ? 'border-parchment-300/50' : 'border-accent/20 bg-accent/[0.02]'
                    }`}
                    onClick={() => handleView(n)}
                  >
                    <div className="p-4 flex items-start gap-3">
                      {/* Icon */}
                      <div className="mt-0.5 flex-shrink-0">
                        {n.isRead ? (
                          <MailOpen size={16} className="text-ink-400" />
                        ) : (
                          <Mail size={16} className="text-accent" />
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {n.title && (
                          <p className={`text-[14px] font-sans font-medium mb-1 ${n.isRead ? 'text-ink-600' : 'text-ink-900'}`}>
                            {n.title}
                          </p>
                        )}
                        <p className={`text-[13px] font-sans leading-relaxed ${n.isRead ? 'text-ink-400' : 'text-ink-600'}`}>
                          {n.content || n.message || ''}
                        </p>
                        <p className="mt-1.5 text-[11px] font-sans text-ink-400">{formatDate(n.createdAt)}</p>
                      </div>

                      {/* Mark read */}
                      {!n.isRead && (
                        <button onClick={(e) => { e.stopPropagation(); handleMarkRead(n.id) }}
                          disabled={actionLoading === `read-${n.id}`}
                          className="flex-shrink-0 p-1.5 text-ink-400 hover:text-accent transition-colors"
                          title="标为已读"
                        >
                          {actionLoading === `read-${n.id}` ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Circle size={8} className="fill-accent text-accent" />
                          )}
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
                {filteredNotifs.length === 0 && (
                  <div className="py-12 text-center text-[13px] font-sans text-ink-400">当前筛选无结果</div>
                )}
              </div>
            )}
          </div>

          {/* Right: Sidebar */}
          <div className="w-full xl:w-[280px] flex-shrink-0 space-y-5">
            {/* Read filter */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">状态筛选</h3>
              <div className="space-y-1">
                {[
                  { key: 'ALL', label: '全部', count: notifStats.total, icon: Inbox },
                  { key: 'UNREAD', label: '未读', count: notifStats.unread, icon: Mail },
                  { key: 'READ', label: '已读', count: notifStats.read, icon: MailOpen },
                ].map(f => (
                  <button
                    key={f.key}
                    onClick={() => setReadFilter(f.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-[13px] font-sans transition-all duration-200 ${
                      readFilter === f.key
                        ? 'bg-accent/8 text-accent'
                        : 'text-ink-500 hover:text-ink-800 hover:bg-parchment-100'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <f.icon size={13} />
                      {f.label}
                    </span>
                    <span className="text-[12px]">{f.count}</span>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Tips */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-3">提示</h3>
              <ul className="space-y-2 text-[12px] font-sans text-ink-500 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="text-accent mt-0.5">·</span>
                  点击通知可查看详情并自动标为已读
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent mt-0.5">·</span>
                  活动审核结果、报名通知等会自动推送
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent mt-0.5">·</span>
                  已读消息可批量清理以保持整洁
                </li>
              </ul>
            </motion.div>
          </div>
        </div>
      </div>
      {/* Detail modal */}
      <AnimatePresence>
        {viewNotif && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
            onClick={() => setViewNotif(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="bg-parchment-50 w-full max-w-[480px] p-8 shadow-xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button onClick={() => setViewNotif(null)} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
                <X size={18} />
              </button>

              <div className="flex items-center gap-2 mb-1">
                <MailOpen size={16} className="text-accent" />
                <span className="text-[11px] font-sans text-ink-400">消息详情</span>
              </div>
              <h3 className="font-display text-xl text-ink-900 mb-1">{viewNotif.title || '系统通知'}</h3>
              <div className="w-8 h-px bg-accent/40 mb-5" />

              <p className="text-[14px] font-sans text-ink-700 leading-relaxed whitespace-pre-wrap">
                {viewNotif.content || viewNotif.message || ''}
              </p>

              <div className="mt-6 pt-4 border-t border-parchment-300/40 flex items-center justify-between">
                <span className="text-[11px] font-sans text-ink-400">{formatDate(viewNotif.createdAt)}</span>
                <span className="text-[11px] font-sans text-green-600 flex items-center gap-1">
                  <CheckCheck size={12} /> 已读
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
