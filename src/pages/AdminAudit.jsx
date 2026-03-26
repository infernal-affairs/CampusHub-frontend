import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, CheckCircle2, XCircle, Clock, MapPin, Users, X, Eye } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'
import { notificationApi } from '../api/notification'

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function AuditDetailPanel({ activity, onClose, onAction }) {
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [loading, setLoading] = useState('')

  const handleApprove = async () => {
    setLoading('approve')
    try {
      const { data: res } = await activityApi.approve(activity.id)
      if (res.code === 200) onAction('已通过审核')
      else onAction(res.message, 'error')
    } catch (e) { onAction(e.response?.data?.message || '操作失败', 'error') }
    finally { setLoading('') }
  }

  const handleReject = async (e) => {
    e.preventDefault()
    if (!rejectReason.trim()) return
    setLoading('reject')
    try {
      const { data: res } = await activityApi.reject(activity.id, rejectReason)
      if (res.code === 200) onAction('已驳回')
      else onAction(res.message, 'error')
    } catch (e) { onAction(e.response?.data?.message || '操作失败', 'error') }
    finally { setLoading('') }
  }

  const a = activity

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-ink-900/30 z-[60]" onClick={onClose} />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="fixed right-0 inset-y-0 w-full max-w-[500px] bg-parchment-50 z-[61] shadow-2xl flex flex-col"
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-parchment-300/60">
          <h3 className="font-display text-lg text-ink-900">审核详情</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Title */}
          <div>
            <h2 className="font-display text-xl text-ink-900 mb-1">{a.title}</h2>
            <div className="w-8 h-px bg-bronze/40 mb-4" />
            <span className="text-[11px] font-sans text-ink-400">{a.categoryName || '未分类'}</span>
          </div>

          {/* Meta */}
          <div className="border border-parchment-300/50 divide-y divide-parchment-300/40">
            {[
              ['开始时间', formatDate(a.startTime)],
              ['结束时间', formatDate(a.endTime)],
              ['活动地点', a.location || '-'],
              ['最大人数', a.maxParticipants > 0 ? `${a.maxParticipants} 人` : '不限'],
              ['报名截止', formatDate(a.registrationDeadline)],
              ['创建者', a.creatorName || `ID: ${a.creatorId}`],
            ].map(([label, value], idx) => (
              <div key={idx} className="flex items-center px-4 py-3">
                <span className="w-20 flex-shrink-0 text-[11px] font-sans text-ink-400">{label}</span>
                <span className="text-[13px] font-sans text-ink-700">{value}</span>
              </div>
            ))}
          </div>

          {/* Description */}
          <div>
            <h4 className="text-[11px] font-sans text-ink-400 mb-3">活动详情</h4>
            <p className="text-[14px] font-sans text-ink-700 leading-relaxed whitespace-pre-wrap">
              {a.description || '暂无详情'}
            </p>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-parchment-300/40 space-y-3">
            <div className="flex gap-3">
              <button onClick={handleApprove} disabled={!!loading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 text-[13px] font-sans border border-green-200 text-green-700 hover:bg-green-50 transition-all duration-300 disabled:opacity-40"
              >
                {loading === 'approve' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                通过
              </button>
              <button onClick={() => setShowReject(!showReject)} disabled={!!loading}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 text-[13px] font-sans border border-red-200 text-red-600 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
              >
                <XCircle size={14} />
                驳回
              </button>
            </div>

            <AnimatePresence>
              {showReject && (
                <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleReject} className="space-y-3"
                >
                  <div>
                    <label className="block text-[11px] font-sans text-ink-400 mb-2">驳回原因</label>
                    <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} required
                      className="w-full px-0 py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans placeholder:text-ink-400 focus:outline-none focus:border-bronze transition-colors duration-300 resize-none"
                      placeholder="请说明驳回原因..." />
                  </div>
                  <button type="submit" disabled={loading === 'reject'}
                    className="w-full py-2 text-[12px] font-sans text-parchment-50 bg-red-600 hover:bg-red-700 transition-colors disabled:opacity-40 flex items-center justify-center gap-1.5"
                  >
                    {loading === 'reject' && <Loader2 size={12} className="animate-spin" />}
                    确认驳回
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </>
  )
}

export default function AdminAudit() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [msg, setMsg] = useState({ text: '', type: '' })

  const fetchPending = async () => {
    setLoading(true)
    try {
      const { data: res } = await activityApi.listPending()
      if (res.code === 200) setActivities(res.data?.records || res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchPending() }, [])

  const handleAction = async (text, type = 'success') => {
    setMsg({ text, type })
    setSelected(null)
    await fetchPending()
    try {
      const { data: bRes } = await notificationApi.badges()
      if (bRes?.code === 200) {
        window.dispatchEvent(new CustomEvent('badge:update', {
          detail: { type: 'dot', path: '/dashboard/audit', show: !!bRes.data?.pendingAudit }
        }))
      }
    } catch (e) { /* ignore */ }
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">活动审核</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">待审核的活动申请</p>
        </div>

        {/* Message */}
        <AnimatePresence>
          {msg.text && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={`mb-4 px-4 py-2.5 text-[13px] font-sans ${msg.type === 'error' ? 'text-red-600 bg-red-50/60' : 'text-green-700 bg-green-50/60'}`}
            >
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : activities.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <CheckCircle2 size={32} className="mx-auto text-green-400 mb-3" />
            <p className="text-[14px] font-sans text-ink-400">暂无待审核活动</p>
          </div>
        ) : (
          <div className="bg-parchment-50 border border-parchment-300/50 overflow-hidden">
            <div className="hidden md:grid grid-cols-[1fr_0.6fr_0.6fr_0.4fr] gap-4 px-6 py-3 border-b border-parchment-300/60 bg-parchment-100/50">
              {['活动名称', '时间', '地点', '操作'].map(h => (
                <span key={h} className="text-[11px] font-sans text-ink-400">{h}</span>
              ))}
            </div>

            <div className="divide-y divide-parchment-300/40">
              {activities.map((act, idx) => (
                <motion.div key={act.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  className="grid grid-cols-1 md:grid-cols-[1fr_0.6fr_0.6fr_0.4fr] gap-2 md:gap-4 px-6 py-4 hover:bg-parchment-100/50 transition-colors duration-200"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-sans text-ink-800 font-medium truncate">{act.title}</p>
                    <p className="text-[11px] font-sans text-ink-400">{act.categoryName || '未分类'}</p>
                  </div>
                  <div className="flex items-center text-[12px] font-sans text-ink-500">
                    <Clock size={12} className="mr-1.5 flex-shrink-0" />
                    {formatDate(act.startTime)}
                  </div>
                  <div className="flex items-center text-[12px] font-sans text-ink-500">
                    <MapPin size={12} className="mr-1.5 flex-shrink-0" />
                    <span className="truncate">{act.location || '-'}</span>
                  </div>
                  <div className="flex items-center">
                    <button onClick={() => setSelected(act)}
                      className="flex items-center gap-1 text-[12px] font-sans text-bronze hover:text-bronze-dark transition-colors"
                    >
                      <Eye size={13} />
                      审核
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <AuditDetailPanel activity={selected} onClose={() => setSelected(null)} onAction={handleAction} />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
