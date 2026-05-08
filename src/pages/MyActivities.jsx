import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Clock, Copy, Check, Ticket, CalendarDays, CheckCircle2, Timer, XCircle, ArrowRight, MessageSquare, Send, X, Trash2, Star } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'
import { messageApi } from '../api/message'

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function MyActivities() {
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [copiedId, setCopiedId] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [tempChat, setTempChat] = useState(null) // { activityId, organizerId, activityTitle }
  const [tempMessages, setTempMessages] = useState([])
  const [tempInput, setTempInput] = useState('')
  const [tempSending, setTempSending] = useState(false)
  const tempEndRef = useRef(null)

  const fetchData = async () => {
    try {
      const { data: res } = await activityApi.getMyRegistrations()
      if (res.code === 200) setRegistrations(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [])

  const handleCopy = (code, id) => {
    navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleDismiss = async (regId) => {
    if (!confirm('确定要移除这条报名记录吗？')) return
    try {
      const { data: res } = await activityApi.dismissRegistration(regId)
      if (res.code === 200) {
        setRegistrations(prev => prev.filter(r => r.id !== regId))
      } else {
        alert(res.message || '移除失败')
      }
    } catch (e) { console.error(e) }
  }

  const stats = useMemo(() => {
    const total = registrations.length
    const registered = registrations.filter(r => r.status === 'REGISTERED').length
    const pending = registrations.filter(r => r.status === 'PENDING_REVIEW').length
    const rejected = registrations.filter(r => r.status === 'REJECTED').length
    const checkedIn = registrations.filter(r => r.checkedIn).length
    return { total, registered, pending, rejected, checkedIn }
  }, [registrations])

  const filtered = filter === 'ALL' ? registrations : registrations.filter(r => r.status === filter)

  return (
    <DashboardLayout>
      <div>
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">我的活动</h2>
          <div className="mt-2 w-10 h-px bg-accent/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">已报名的活动与签到验证码</p>
        </div>

        {/* Two-column layout */}
        <div className="flex flex-col xl:flex-row gap-6">
          {/* Left: Activity list */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 size={24} className="animate-spin text-accent" />
              </div>
            ) : registrations.length === 0 ? (
              <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
                <Ticket size={32} className="mx-auto text-ink-300 mb-3" />
                <p className="text-[14px] font-sans text-ink-400">暂无已报名活动</p>
                <Link to="/dashboard/activities" className="mt-3 inline-block text-[13px] font-sans text-accent hover:text-accent-dark transition-colors">
                  去活动广场看看 →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((reg, idx) => (
                  <motion.div
                    key={reg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.04 }}
                    className="bg-parchment-50 border border-parchment-300/50 hover:border-accent/20 transition-all duration-300"
                  >
                    <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* Activity info */}
                      <div className="flex-1 min-w-0">
                        <Link to={`/dashboard/activities/${reg.activityId}`}
                          className="font-display text-lg text-ink-900 hover:text-accent transition-colors duration-300 line-clamp-1"
                        >
                          {reg.activityTitle || `活动 #${reg.activityId}`}
                        </Link>
                        <div className="mt-2 flex flex-wrap items-center gap-4">
                          <span className="flex items-center gap-1.5 text-[12px] font-sans text-ink-400">
                            <Clock size={12} />
                            {formatDate(reg.registeredAt)}
                          </span>
                          <span className={`px-2 py-0.5 text-[11px] font-sans ${
                            reg.status === 'REGISTERED' ? 'text-green-700 bg-green-50' :
                            reg.status === 'PENDING_REVIEW' ? 'text-yellow-600 bg-yellow-50' :
                            reg.status === 'REJECTED' ? 'text-red-600 bg-red-50' :
                            'text-ink-500 bg-parchment-200'
                          }`}>
                            {reg.status === 'REGISTERED' ? '已通过' :
                             reg.status === 'PENDING_REVIEW' ? '待审核' :
                             reg.status === 'REJECTED' ? '未通过' : reg.status}
                          </span>
                          {reg.checkedIn && (
                            <span className="px-2 py-0.5 text-[11px] font-sans text-blue-600 bg-blue-50">已签到</span>
                          )}
                          {reg.activityEndTime && new Date(reg.activityEndTime) < new Date() && (
                            <span className="px-2 py-0.5 text-[11px] font-sans text-ink-500 bg-parchment-200">已结束</span>
                          )}
                        </div>
                      </div>

                      {/* Contact organizer */}
                      {reg.status === 'REGISTERED' && reg.creatorId && (
                        <button
                          onClick={() => setTempChat({ activityId: reg.activityId, organizerId: reg.creatorId, activityTitle: reg.activityTitle })}
                          className="px-3 py-1.5 text-[12px] font-sans text-accent bg-accent/10 hover:bg-accent/20 transition-colors flex items-center gap-1 flex-shrink-0"
                        >
                          <MessageSquare size={13} />联系组织者
                        </button>
                      )}

                      {/* Checkin code */}
                      {reg.status === 'REGISTERED' && reg.checkinCode && (
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <div className="text-right">
                            <p className="text-[11px] font-sans text-ink-400">签到码</p>
                            <p className="font-display text-lg text-accent tracking-[0.1em] font-medium">{reg.checkinCode}</p>
                          </div>
                          <button
                            onClick={() => handleCopy(reg.checkinCode, reg.id)}
                            className="p-2 border border-parchment-300 text-ink-400 hover:text-accent hover:border-accent transition-all duration-300"
                          >
                            {copiedId === reg.id ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                        </div>
                      )}
                      {/* Feedback & Dismiss for finished/gone activities */}
                      {((!reg.activityTitle) || (reg.activityEndTime && new Date(reg.activityEndTime) < new Date()) || reg.status === 'REJECTED') && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {reg.activityEndTime && new Date(reg.activityEndTime) < new Date() && reg.status === 'REGISTERED' && (
                            <Link
                              to={`/dashboard/activities/${reg.activityId}?tab=feedback`}
                              className="px-3 py-1.5 text-[12px] font-sans text-amber-600 bg-amber-50 hover:bg-amber-100 transition-colors flex items-center gap-1"
                            >
                              <Star size={13} />评价活动
                            </Link>
                          )}
                          <button
                            onClick={() => handleDismiss(reg.id)}
                            className="p-1.5 text-ink-400 hover:text-red-500 transition-colors"
                            title="移除记录"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                {filtered.length === 0 && (
                  <div className="py-12 text-center text-[13px] font-sans text-ink-400">当前筛选无结果</div>
                )}
              </div>
            )}
          </div>

          {/* Right: Sidebar */}
          <div className="w-full xl:w-[280px] flex-shrink-0 space-y-5">
            {/* Stats overview */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">报名概览</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-sans text-ink-600">
                    <CalendarDays size={14} className="text-ink-400" /> 总报名
                  </span>
                  <span className="text-[15px] font-display font-medium text-ink-900">{stats.total}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-sans text-green-700">
                    <CheckCircle2 size={14} /> 已通过
                  </span>
                  <span className="text-[15px] font-display font-medium text-green-700">{stats.registered}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[13px] font-sans text-yellow-600">
                    <Timer size={14} /> 待审核
                  </span>
                  <span className="text-[15px] font-display font-medium text-yellow-600">{stats.pending}</span>
                </div>
                {stats.rejected > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[13px] font-sans text-red-500">
                      <XCircle size={14} /> 未通过
                    </span>
                    <span className="text-[15px] font-display font-medium text-red-500">{stats.rejected}</span>
                  </div>
                )}
              </div>
              {stats.registered > 0 && (
                <div className="mt-4 pt-4 border-t border-parchment-300/40">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-sans text-ink-400">签到率</span>
                    <span className="text-[12px] font-sans text-ink-600">
                      {stats.checkedIn}/{stats.registered}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-parchment-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-500"
                      style={{ width: `${stats.registered > 0 ? (stats.checkedIn / stats.registered) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              )}
            </motion.div>

            {/* Filter */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">状态筛选</h3>
              <div className="space-y-1">
                {[
                  { key: 'ALL', label: '全部', count: stats.total },
                  { key: 'REGISTERED', label: '已通过', count: stats.registered },
                  { key: 'PENDING_REVIEW', label: '待审核', count: stats.pending },
                  { key: 'REJECTED', label: '未通过', count: stats.rejected },
                ].filter(f => f.key === 'ALL' || f.count > 0).map(f => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-[13px] font-sans transition-all duration-200 ${
                      filter === f.key
                        ? 'bg-accent/8 text-accent'
                        : 'text-ink-500 hover:text-ink-800 hover:bg-parchment-100'
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className="text-[12px]">{f.count}</span>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Quick link */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Link
                to="/dashboard/activities"
                className="flex items-center justify-between w-full px-6 py-4 bg-ink-900 text-parchment-100 hover:bg-ink-700 transition-colors duration-300 group"
              >
                <div>
                  <p className="text-[13px] font-sans font-medium">发现更多活动</p>
                  <p className="text-[11px] font-sans text-parchment-400 mt-0.5">浏览活动广场</p>
                </div>
                <ArrowRight size={16} className="text-parchment-400 group-hover:translate-x-1 transition-transform duration-300" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
      {/* Temp Chat Modal */}
      <TempChatModal
        tempChat={tempChat}
        onClose={async () => {
          if (tempChat) {
            try { await messageApi.deleteTempConversation(tempChat.activityId, tempChat.organizerId) } catch (e) {}
          }
          setTempChat(null)
          setTempMessages([])
          setTempInput('')
        }}
        messages={tempMessages}
        setMessages={setTempMessages}
        input={tempInput}
        setInput={setTempInput}
        sending={tempSending}
        setSending={setTempSending}
        endRef={tempEndRef}
      />
    </DashboardLayout>
  )
}

function TempChatModal({ tempChat, onClose, messages, setMessages, input, setInput, sending, setSending, endRef }) {
  const fetchMessages = useCallback(async () => {
    if (!tempChat) return
    try {
      const { data: res } = await messageApi.getTempMessages(tempChat.activityId, tempChat.organizerId)
      if (res.code === 200) setMessages(res.data || [])
    } catch (e) { console.error(e) }
  }, [tempChat, setMessages])

  useEffect(() => {
    if (!tempChat) return
    fetchMessages()
    const interval = setInterval(fetchMessages, 3000)
    return () => clearInterval(interval)
  }, [tempChat, fetchMessages])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, endRef])

  const handleSend = async () => {
    if (!input.trim() || !tempChat || sending) return
    setSending(true)
    try {
      const { data: res } = await messageApi.sendTemp(tempChat.organizerId, tempChat.activityId, input.trim())
      if (res.code === 200) { setInput(''); fetchMessages() }
      else alert(res.message)
    } catch (e) { console.error(e) }
    finally { setSending(false) }
  }

  return (
    <AnimatePresence>
      {tempChat && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
            className="bg-white w-[420px] max-h-[520px] shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3 border-b border-parchment-300/50 flex items-center justify-between">
              <div>
                <h3 className="font-display text-[15px] text-ink-900">临时对话</h3>
                <p className="text-[11px] text-ink-400 mt-0.5">{tempChat.activityTitle}</p>
              </div>
              <button onClick={onClose} className="text-ink-400 hover:text-ink-700 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2" style={{ minHeight: 200, maxHeight: 340 }}>
              {messages.length === 0 && (
                <div className="py-8 text-center text-[12px] text-ink-400">暂无消息，发送第一条消息吧</div>
              )}
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.isMine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] px-3 py-2 text-[13px] font-sans ${
                    msg.isMine ? 'bg-ink-900 text-parchment-100' : 'bg-parchment-100 border border-parchment-300/50 text-ink-800'
                  }`}>
                    <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                    <div className={`text-[10px] mt-1 ${msg.isMine ? 'text-parchment-400' : 'text-ink-300'}`}>
                      {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <div className="px-4 py-3 border-t border-parchment-300/50">
              <div className="flex gap-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="输入消息（仅支持文字）..."
                  className="flex-1 px-3 py-2 text-[13px] font-sans bg-parchment-50 border border-parchment-300 focus:border-accent focus:outline-none transition-colors"
                />
                <button
                  onClick={handleSend}
                  disabled={sending || !input.trim()}
                  className="px-4 py-2 bg-ink-900 text-parchment-100 hover:bg-ink-700 transition-colors disabled:opacity-50"
                >
                  <Send size={14} />
                </button>
              </div>
              <p className="text-[10px] text-ink-300 mt-2">关闭窗口后消息将被清除</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
