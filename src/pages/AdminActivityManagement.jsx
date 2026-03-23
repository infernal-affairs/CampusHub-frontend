import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Clock, MapPin, Users, Eye, X, ShieldOff, CheckCircle2, XCircle, Search, Trash2 } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'

const STATUS_LABEL = {
  DRAFT: '草稿', PENDING_AUDIT: '待审核', APPROVED: '报名中', REJECTED: '已驳回',
  REGISTRATION_CLOSED: '报名截止', IN_PROGRESS: '进行中', FINISHED: '已结束', CANCELLED: '已取消',
}
const STATUS_COLOR = {
  DRAFT: 'text-ink-500 bg-parchment-200',
  PENDING_AUDIT: 'text-yellow-600 bg-yellow-50',
  APPROVED: 'text-green-700 bg-green-50',
  REJECTED: 'text-red-600 bg-red-50',
  IN_PROGRESS: 'text-blue-600 bg-blue-50',
  REGISTRATION_CLOSED: 'text-orange-600 bg-orange-50',
  FINISHED: 'text-ink-500 bg-parchment-200',
  CANCELLED: 'text-red-400 bg-red-50/50',
}

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function ActivityDetailPanel({ activity, onClose, onAction }) {
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [loading, setLoading] = useState('')

  const a = activity

  const handleApprove = async () => {
    setLoading('approve')
    try {
      const { data: res } = await activityApi.approve(a.id)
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
      const { data: res } = await activityApi.reject(a.id, rejectReason)
      if (res.code === 200) onAction('已驳回')
      else onAction(res.message, 'error')
    } catch (e) { onAction(e.response?.data?.message || '操作失败', 'error') }
    finally { setLoading('') }
  }

  const handleForceWithdraw = async () => {
    if (!window.confirm(`确定要强制下架活动「${a.title}」吗？`)) return
    setLoading('withdraw')
    try {
      const { data: res } = await activityApi.forceWithdraw(a.id)
      if (res.code === 200) onAction('已强制下架')
      else onAction(res.message, 'error')
    } catch (e) { onAction(e.response?.data?.message || '操作失败', 'error') }
    finally { setLoading('') }
  }

  const handleDelete = async () => {
    if (!window.confirm(`确定要删除活动「${a.title}」吗？此操作不可恢复。`)) return
    setLoading('delete')
    try {
      const { data: res } = await activityApi.adminDelete(a.id)
      if (res.code === 200) onAction('已删除')
      else onAction(res.message, 'error')
    } catch (e) { onAction(e.response?.data?.message || '操作失败', 'error') }
    finally { setLoading('') }
  }

  const canAudit = a.status === 'PENDING_AUDIT'
  const canWithdraw = ['APPROVED', 'IN_PROGRESS', 'REGISTRATION_CLOSED', 'PENDING_AUDIT'].includes(a.status)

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
          <h3 className="font-display text-lg text-ink-900">活动详情</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="font-display text-xl text-ink-900">{a.title}</h2>
              <span className={`flex-shrink-0 px-2 py-0.5 text-[11px] font-sans ${STATUS_COLOR[a.status] || 'text-ink-500 bg-parchment-200'}`}>
                {STATUS_LABEL[a.status] || a.status}
              </span>
            </div>
            <div className="w-8 h-px bg-bronze/40 mb-4" />
            <span className="text-[11px] font-sans text-ink-400">{a.categoryName || '未分类'}</span>
          </div>

          <div className="border border-parchment-300/50 divide-y divide-parchment-300/40">
            {[
              ['开始时间', formatDate(a.startTime)],
              ['结束时间', formatDate(a.endTime)],
              ['活动地点', a.location || '-'],
              ['最大人数', a.maxParticipants > 0 ? `${a.maxParticipants} 人` : '不限'],
              ['当前报名', `${a.currentParticipants || 0} 人`],
              ['报名截止', formatDate(a.registrationDeadline)],
              ['创建者', a.creatorName || `ID: ${a.creatorId}`],
            ].map(([label, value], idx) => (
              <div key={idx} className="flex items-center px-4 py-3">
                <span className="w-20 flex-shrink-0 text-[11px] font-sans text-ink-400">{label}</span>
                <span className="text-[13px] font-sans text-ink-700">{value}</span>
              </div>
            ))}
          </div>

          <div>
            <h4 className="text-[11px] font-sans text-ink-400 mb-3">活动详情</h4>
            <p className="text-[14px] font-sans text-ink-700 leading-relaxed whitespace-pre-wrap">
              {a.description || '暂无详情'}
            </p>
          </div>

          {a.status === 'REJECTED' && a.rejectReason && (
            <div className="px-3 py-2 border border-red-200/60 bg-red-50/30">
              <span className="text-[11px] font-sans text-red-500">驳回原因：</span>
              <span className="text-[12px] font-sans text-red-600">{a.rejectReason}</span>
            </div>
          )}

          <div className="pt-4 border-t border-parchment-300/40 space-y-3">
            {canAudit && (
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
            )}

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

            {canWithdraw && (
              <button onClick={handleForceWithdraw} disabled={!!loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-[13px] font-sans border border-orange-200 text-orange-600 hover:bg-orange-50 transition-all duration-300 disabled:opacity-40"
              >
                {loading === 'withdraw' ? <Loader2 size={14} className="animate-spin" /> : <ShieldOff size={14} />}
                强制下架
              </button>
            )}

            <button onClick={handleDelete} disabled={!!loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-[13px] font-sans border border-red-200 text-red-600 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
            >
              {loading === 'delete' ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              删除活动
            </button>
          </div>
        </div>
      </motion.div>
    </>
  )
}

export default function AdminActivityManagement() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [statusFilter, setStatusFilter] = useState('')
  const [keyword, setKeyword] = useState('')

  const fetchActivities = useCallback(async () => {
    setLoading(true)
    try {
      const { data: res } = await activityApi.listAllAdmin()
      if (res.code === 200) setActivities(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchActivities() }, [fetchActivities])

  const handleAction = (text, type = 'success') => {
    setMsg({ text, type })
    setSelected(null)
    fetchActivities()
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const filtered = activities.filter(a => {
    if (statusFilter && a.status !== statusFilter) return false
    if (keyword && !a.title?.toLowerCase().includes(keyword.toLowerCase()) &&
        !a.creatorName?.toLowerCase().includes(keyword.toLowerCase())) return false
    return true
  })

  return (
    <DashboardLayout>
      <div className="max-w-5xl">
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">活动管理</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">管理所有活动，审核、下架</p>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input type="text" value={keyword} onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索活动名称、创建者..."
              className="w-full pl-9 pr-4 py-2.5 text-[13px] font-sans text-ink-800 bg-parchment-50 border border-parchment-300/60 focus:border-bronze focus:outline-none placeholder:text-ink-400 transition-colors duration-300"
            />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2.5 text-[13px] font-sans text-ink-700 bg-parchment-50 border border-parchment-300/60 focus:border-bronze focus:outline-none transition-colors duration-300 appearance-none cursor-pointer"
          >
            <option value="">全部状态</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        <AnimatePresence>
          {msg.text && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={`mb-4 px-4 py-2.5 text-[13px] font-sans ${msg.type === 'error' ? 'text-red-600 bg-red-50/60' : 'text-green-700 bg-green-50/60'}`}
            >
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <p className="text-[14px] font-sans text-ink-400">暂无活动数据</p>
          </div>
        ) : (
          <div className="bg-parchment-50 border border-parchment-300/50 overflow-hidden">
            <div className="hidden md:grid grid-cols-[1fr_0.5fr_0.5fr_0.5fr_0.3fr] gap-4 px-6 py-3 border-b border-parchment-300/60 bg-parchment-100/50">
              {['活动名称', '状态', '时间', '创建者', '操作'].map(h => (
                <span key={h} className="text-[11px] font-sans text-ink-400">{h}</span>
              ))}
            </div>

            <div className="divide-y divide-parchment-300/40">
              {filtered.map((act, idx) => (
                <motion.div key={act.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.02 }}
                  className="grid grid-cols-1 md:grid-cols-[1fr_0.5fr_0.5fr_0.5fr_0.3fr] gap-2 md:gap-4 px-6 py-4 hover:bg-parchment-100/50 transition-colors duration-200"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-sans text-ink-800 font-medium truncate">{act.title}</p>
                    <p className="text-[11px] font-sans text-ink-400">{act.categoryName || '未分类'}</p>
                  </div>
                  <div className="flex items-center">
                    <span className={`px-2 py-0.5 text-[11px] font-sans ${STATUS_COLOR[act.status] || 'text-ink-500 bg-parchment-200'}`}>
                      {STATUS_LABEL[act.status] || act.status}
                    </span>
                  </div>
                  <div className="flex items-center text-[12px] font-sans text-ink-500">
                    <Clock size={12} className="mr-1.5 flex-shrink-0" />
                    {formatDate(act.startTime)}
                  </div>
                  <div className="flex items-center text-[12px] font-sans text-ink-500 truncate">
                    {act.creatorName || '-'}
                  </div>
                  <div className="flex items-center">
                    <button onClick={() => setSelected(act)}
                      className="flex items-center gap-1 text-[12px] font-sans text-bronze hover:text-bronze-dark transition-colors"
                    >
                      <Eye size={13} />
                      详情
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        <p className="mt-4 text-[12px] font-sans text-ink-400">共 {filtered.length} 条活动</p>
      </div>

      <AnimatePresence>
        {selected && (
          <ActivityDetailPanel activity={selected} onClose={() => setSelected(null)} onAction={handleAction} />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
