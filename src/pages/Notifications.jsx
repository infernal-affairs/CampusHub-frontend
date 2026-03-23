import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Bell, CheckCheck, Circle, Mail, MailOpen } from 'lucide-react'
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

  const handleMarkRead = async (id) => {
    setActionLoading(`read-${id}`)
    try {
      const { data: res } = await notificationApi.markRead(id)
      if (res.code === 200) fetchData()
    } catch (e) { /* ignore */ }
    finally { setActionLoading('') }
  }

  const handleMarkAllRead = async () => {
    setActionLoading('all')
    try {
      const { data: res } = await notificationApi.markAllRead()
      if (res.code === 200) fetchData()
    } catch (e) { /* ignore */ }
    finally { setActionLoading('') }
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">消息通知</h2>
            <div className="mt-2 w-10 h-px bg-bronze/40" />
            {unreadCount > 0 && (
              <p className="mt-3 text-[13px] font-sans text-ink-500">
                <span className="text-bronze font-medium">{unreadCount}</span> 条未读消息
              </p>
            )}
          </div>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} disabled={actionLoading === 'all'}
              className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-parchment-300 text-ink-500 hover:border-bronze hover:text-bronze transition-all duration-300 disabled:opacity-40"
            >
              {actionLoading === 'all' ? <Loader2 size={13} className="animate-spin" /> : <CheckCheck size={13} />}
              全部已读
            </button>
          )}
        </div>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <Bell size={32} className="mx-auto text-ink-300 mb-3" />
            <p className="text-[14px] font-sans text-ink-400">暂无通知消息</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n, idx) => (
              <motion.div key={n.id}
                initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.03 }}
                className={`bg-parchment-50 border transition-all duration-300 ${
                  n.isRead ? 'border-parchment-300/50' : 'border-bronze/20 bg-bronze/[0.02]'
                }`}
              >
                <div className="p-4 flex items-start gap-3">
                  {/* Icon */}
                  <div className="mt-0.5 flex-shrink-0">
                    {n.isRead ? (
                      <MailOpen size={16} className="text-ink-400" />
                    ) : (
                      <Mail size={16} className="text-bronze" />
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
                    <button onClick={() => handleMarkRead(n.id)}
                      disabled={actionLoading === `read-${n.id}`}
                      className="flex-shrink-0 p-1.5 text-ink-400 hover:text-bronze transition-colors"
                      title="标为已读"
                    >
                      {actionLoading === `read-${n.id}` ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Circle size={8} className="fill-bronze text-bronze" />
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
