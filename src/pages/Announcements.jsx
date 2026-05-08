import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Megaphone, Pin, Clock, Plus, Pen, Trash2, X, Eye, EyeOff, CheckSquare, Square, ChevronDown, FileText, AlertTriangle, AlertCircle, Mail, MailOpen, Inbox } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { announcementApi } from '../api/announcement'
import { storage } from '../utils/storage'

const TYPE_LABEL = { GENERAL: '通知', IMPORTANT: '重要', URGENT: '紧急' }
const TYPE_COLOR = {
  GENERAL: 'text-ink-500 bg-parchment-200',
  IMPORTANT: 'text-blue-600 bg-blue-50',
  URGENT: 'text-red-600 bg-red-50',
}

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function AnnouncementFormModal({ announcement, onClose, onSaved }) {
  const isEdit = !!announcement
  const [form, setForm] = useState({
    title: announcement?.title || '',
    content: announcement?.content || '',
    type: announcement?.type || 'GENERAL',
    pinned: announcement?.pinned === 1 || false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = { ...form, pinned: form.pinned ? 1 : 0 }
      const { data: res } = isEdit
        ? await announcementApi.update(announcement.id, payload)
        : await announcementApi.create(payload)
      if (res.code === 200) { onSaved(); onClose() }
      else setError(res.message)
    } catch (err) {
      setError(err.response?.data?.message || '操作失败')
    } finally { setLoading(false) }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="bg-parchment-50 w-full max-w-[480px] p-8 shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
          <X size={18} />
        </button>

        <h3 className="font-display text-xl text-ink-900 mb-1">{isEdit ? '编辑公告' : '发布公告'}</h3>
        <div className="w-8 h-px bg-accent/40 mb-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">标题</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required
              className="form-input !py-2" placeholder="公告标题" />
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">类型</label>
            <div className="flex gap-2">
              {[{ v: 'GENERAL', l: '通知' }, { v: 'IMPORTANT', l: '重要' }, { v: 'URGENT', l: '紧急' }].map(opt => (
                <button key={opt.v} type="button" onClick={() => setForm({ ...form, type: opt.v })}
                  className={`px-4 py-1.5 text-[12px] font-sans border transition-all duration-300 ${
                    form.type === opt.v ? 'border-accent bg-accent/8 text-accent' : 'border-parchment-300 text-ink-500 hover:border-ink-400'
                  }`}
                >{opt.l}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">内容</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={5} required
              className="w-full px-0 py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans placeholder:text-ink-400 focus:outline-none focus:border-accent transition-colors duration-300 resize-none"
              placeholder="公告内容..." />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              className="w-4 h-4 accent-accent" />
            <span className="text-[13px] font-sans text-ink-600">置顶公告</span>
          </label>

          {error && <p className="text-[13px] text-red-500 font-sans">{error}</p>}

          <div className="pt-2">
            <button type="submit" disabled={loading} className="form-btn flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? '保存中...' : isEdit ? '保存修改' : '发布公告'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

export default function Announcements() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [actionLoading, setActionLoading] = useState('')
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [selected, setSelected] = useState(new Set())
  const [expanded, setExpanded] = useState(new Set())
  const [sessionRead, setSessionRead] = useState(new Set())
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [readFilter, setReadFilter] = useState('ALL')
  const [readIds, setReadIds] = useState(new Set())
  const [unreadCount, setUnreadCount] = useState(0)

  const user = storage.getUser()
  const isAdmin = user?.roles?.includes('ADMIN')

  const fetchReadStatus = async () => {
    try {
      const [idsRes, countRes] = await Promise.all([
        announcementApi.readIds(),
        announcementApi.unreadCount(),
      ])
      if (idsRes.data?.code === 200) setReadIds(new Set(idsRes.data.data || []))
      if (countRes.data?.code === 200) {
        const d = countRes.data.data
        setUnreadCount(typeof d === 'number' ? d : (d?.unreadCount || 0))
      }
    } catch (e) { /* ignore */ }
  }

  const fetchAnnouncements = async () => {
    setLoading(true)
    try {
      const { data: res } = isAdmin
        ? await announcementApi.listAll()
        : await announcementApi.listActive()
      if (res.code === 200) setAnnouncements(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => {
    fetchAnnouncements()
    fetchReadStatus()
  }, [])

  const toggleExpand = (id) => {
    setExpanded(prev => {
      const n = new Set(prev)
      if (n.has(id)) { n.delete(id); return n }
      n.add(id)
      if (!sessionRead.has(id) && !readIds.has(id)) {
        setSessionRead(r => { const nr = new Set(r); nr.add(id); return nr })
        setReadIds(r => { const nr = new Set(r); nr.add(id); return nr })
        setUnreadCount(c => Math.max(0, c - 1))
        announcementApi.markRead(id).catch(() => {})
        window.dispatchEvent(new CustomEvent('badge:update', { detail: { type: 'announcement', delta: -1 } }))
      }
      return n
    })
  }

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === 1 ? 0 : 1
    setActionLoading(`status-${id}`)
    try {
      const { data: res } = await announcementApi.updateStatus(id, newStatus)
      if (res.code === 200) { showMsg(newStatus === 1 ? '已发布' : '已下架'); fetchAnnouncements() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const toggleSelect = (id) => {
    setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }

  const toggleSelectAll = () => {
    setSelected(selected.size === announcements.length ? new Set() : new Set(announcements.map(a => a.id)))
  }

  const handleBatchOffline = async () => {
    const ids = [...selected].filter(id => announcements.find(a => a.id === id)?.status === 1)
    if (ids.length === 0) { showMsg('所选中没有已发布的公告', 'error'); return }
    if (!confirm(`确认下架 ${ids.length} 条公告？`)) return
    setActionLoading('batch')
    try {
      await Promise.all(ids.map(id => announcementApi.updateStatus(id, 0)))
      showMsg(`已下架 ${ids.length} 条`); setSelected(new Set()); fetchAnnouncements()
    } catch (e) { showMsg('批量操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const handleBatchDelete = async () => {
    const ids = [...selected]
    if (ids.some(id => announcements.find(a => a.id === id)?.status === 1)) {
      showMsg('请先下架所选公告再删除', 'error'); return
    }
    if (!confirm(`确认删除 ${ids.length} 条公告？`)) return
    setActionLoading('batch')
    try {
      await Promise.all(ids.map(id => announcementApi.remove(id)))
      showMsg(`已删除 ${ids.length} 条`); setSelected(new Set()); fetchAnnouncements()
    } catch (e) { showMsg('批量删除失败', 'error') }
    finally { setActionLoading('') }
  }

  const handleDelete = async (id) => {
    if (!confirm('确认删除此公告？')) return
    setActionLoading(`delete-${id}`)
    try {
      const { data: res } = await announcementApi.remove(id)
      if (res.code === 200) { showMsg('已删除'); fetchAnnouncements() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const annStats = useMemo(() => {
    const total = announcements.length
    const published = announcements.filter(a => a.status === 1).length
    const draft = total - published
    const pinned = announcements.filter(a => a.pinned === 1).length
    const general = announcements.filter(a => a.type === 'GENERAL').length
    const important = announcements.filter(a => a.type === 'IMPORTANT').length
    const urgent = announcements.filter(a => a.type === 'URGENT').length
    return { total, published, draft, pinned, general, important, urgent }
  }, [announcements])

  const isUnread = (ann) => !readIds.has(ann.id) && !sessionRead.has(ann.id)

  const filteredAnnouncements = announcements
    .filter(a => typeFilter === 'ALL' || a.type === typeFilter)
    .filter(a => {
      if (readFilter === 'UNREAD') return isUnread(a)
      if (readFilter === 'READ') return !isUnread(a)
      return true
    })

  return (
    <DashboardLayout>
      <div>
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">系统公告</h2>
            <div className="mt-2 w-10 h-px bg-accent/40" />
          </div>
          {isAdmin && (
            <div className="flex items-center gap-2">
              {selected.size > 0 && (
                <>
                  <button onClick={handleBatchOffline} disabled={actionLoading === 'batch'}
                    className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-sans border border-parchment-300 text-ink-500 hover:border-ink-400 transition-all disabled:opacity-40"
                  >
                    {actionLoading === 'batch' ? <Loader2 size={13} className="animate-spin" /> : <EyeOff size={13} />}
                    下架所选({selected.size})
                  </button>
                  <button onClick={handleBatchDelete} disabled={actionLoading === 'batch'}
                    className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-sans border border-red-200 text-red-400 hover:border-red-400 hover:text-red-600 transition-all disabled:opacity-40"
                  >
                    {actionLoading === 'batch' ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    删除所选({selected.size})
                  </button>
                </>
              )}
              <button onClick={() => { setEditTarget(null); setShowForm(true) }}
                className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300"
              >
                <Plus size={14} />
                发布公告
              </button>
            </div>
          )}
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

        {/* Two-column layout */}
        <div className="flex flex-col xl:flex-row gap-6">
          {/* Left: List */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 size={24} className="animate-spin text-accent" />
              </div>
            ) : announcements.length === 0 ? (
              <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
                <Megaphone size={32} className="mx-auto text-ink-300 mb-3" />
                <p className="text-[14px] font-sans text-ink-400">暂无公告</p>
              </div>
            ) : (
              <div className="space-y-4">
                {isAdmin && announcements.length > 0 && (
                  <div className="flex items-center gap-2 pb-1">
                    <button onClick={toggleSelectAll} className="flex items-center gap-1.5 text-[12px] font-sans text-ink-400 hover:text-ink-700 transition-colors">
                      {selected.size === announcements.length
                        ? <CheckSquare size={14} className="text-accent" />
                        : <Square size={14} />}
                      {selected.size === announcements.length ? '取消全选' : `全选（${announcements.length}）`}
                    </button>
                  </div>
                )}
                {filteredAnnouncements.map((ann, idx) => (
                  <motion.div key={ann.id}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.04 }}
                    className={`relative border transition-all duration-200 ${
                      selected.has(ann.id)
                        ? 'border-accent/50 bg-accent/[0.02]'
                        : isUnread(ann)
                          ? 'border-l-[3px] border-l-red-400 border-parchment-300/50 bg-parchment-50/90'
                          : 'border-parchment-300/50 bg-parchment-50'
                    }`}
                  >
                    <div className="p-5 lg:p-6">
                      {/* Header line */}
                      <div className="flex items-center gap-2 mb-3">
                        {isAdmin && (
                          <button onClick={() => toggleSelect(ann.id)} className="flex-shrink-0">
                            {selected.has(ann.id)
                              ? <CheckSquare size={14} className="text-accent" />
                              : <Square size={14} className="text-ink-300 hover:text-ink-500" />}
                          </button>
                        )}
                        {ann.pinned === 1 && <Pin size={13} className="text-accent flex-shrink-0" />}
                        <span className={`px-2 py-0.5 text-[11px] font-sans ${TYPE_COLOR[ann.type] || 'text-ink-500 bg-parchment-200'}`}>
                          {TYPE_LABEL[ann.type] || ann.type}
                        </span>
                        {isAdmin && ann.status !== 1 && (
                          <span className="px-2 py-0.5 text-[11px] font-sans text-ink-400 bg-parchment-200">未发布</span>
                        )}
                        <span className="ml-auto flex items-center gap-1 text-[11px] font-sans text-ink-400">
                          <Clock size={11} />
                          {formatDate(ann.createdAt)}
                        </span>
                      </div>

                      {/* Title row (always visible, clickable) */}
                      <button
                        onClick={() => toggleExpand(ann.id)}
                        className="w-full flex items-center gap-2 text-left group"
                      >
                        {isUnread(ann) && (
                          <span className="w-[7px] h-[7px] bg-red-500 rounded-full flex-shrink-0" />
                        )}
                        <h3 className={`font-display text-lg flex-1 ${isUnread(ann) ? 'text-ink-900 font-semibold' : 'text-ink-900'}`}>{ann.title}</h3>
                        <ChevronDown
                          size={16}
                          className={`text-ink-400 flex-shrink-0 transition-transform duration-200 ${expanded.has(ann.id) ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {/* Content (expandable) */}
                      <AnimatePresence initial={false}>
                        {expanded.has(ann.id) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="overflow-hidden"
                          >
                            <p className="mt-3 text-[14px] font-sans text-ink-600 leading-relaxed whitespace-pre-wrap">{ann.content}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Admin actions */}
                      {isAdmin && (
                        <div className="mt-4 pt-3 border-t border-parchment-300/40 flex items-center gap-2">
                          <button onClick={() => { setEditTarget(ann); setShowForm(true) }}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:border-ink-400 hover:text-ink-700 transition-all duration-300"
                          ><Pen size={12} />编辑</button>
                          <button onClick={() => handleToggleStatus(ann.id, ann.status)}
                            disabled={actionLoading === `status-${ann.id}`}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:border-ink-400 transition-all duration-300 disabled:opacity-40"
                          >
                            {actionLoading === `status-${ann.id}` ? <Loader2 size={12} className="animate-spin" /> :
                              ann.status === 1 ? <EyeOff size={12} /> : <Eye size={12} />}
                            {ann.status === 1 ? '下架' : '发布'}
                          </button>
                          <button onClick={() => handleDelete(ann.id)}
                            disabled={actionLoading === `delete-${ann.id}` || ann.status === 1}
                            title={ann.status === 1 ? '请先下架才能删除' : '删除'}
                            className={`flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border transition-all duration-300 ${
                              ann.status === 1
                                ? 'border-parchment-200 text-ink-300 cursor-not-allowed'
                                : 'border-red-200 text-red-500 hover:bg-red-50 disabled:opacity-40'
                            }`}
                          ><Trash2 size={12} />删除</button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                {filteredAnnouncements.length === 0 && (
                  <div className="py-12 text-center text-[13px] font-sans text-ink-400">当前筛选无结果</div>
                )}
              </div>
            )}
          </div>

          {/* Right: Sidebar */}
          <div className="w-full xl:w-[280px] flex-shrink-0 space-y-5">
            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">公告概览</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-sans text-ink-600">总数</span>
                  <span className="text-[15px] font-display font-medium text-ink-900">{annStats.total}</span>
                </div>
                {isAdmin && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-[13px] font-sans text-green-700">
                        <Eye size={13} /> 已发布
                      </span>
                      <span className="text-[15px] font-display font-medium text-green-700">{annStats.published}</span>
                    </div>
                    {annStats.draft > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-[13px] font-sans text-ink-400">
                          <EyeOff size={13} /> 未发布
                        </span>
                        <span className="text-[15px] font-display font-medium text-ink-400">{annStats.draft}</span>
                      </div>
                    )}
                  </>
                )}
                {annStats.pinned > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[13px] font-sans text-accent">
                      <Pin size={13} /> 置顶
                    </span>
                    <span className="text-[15px] font-display font-medium text-accent">{annStats.pinned}</span>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Read status filter */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">状态筛选</h3>
              <div className="space-y-1">
                {[
                  { key: 'ALL', label: '全部', icon: Inbox, count: announcements.length },
                  { key: 'UNREAD', label: '未读', icon: Mail, count: unreadCount },
                  { key: 'READ', label: '已读', icon: MailOpen, count: announcements.length - unreadCount },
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
                    <span className={`text-[12px] ${f.key === 'UNREAD' && f.count > 0 ? 'min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white rounded-full px-1 text-[10px] font-medium' : ''}`}>
                      {f.count}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Type filter */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="bg-parchment-50 border border-parchment-300/50 p-6"
            >
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">类型筛选</h3>
              <div className="space-y-1">
                {[
                  { key: 'ALL', label: '全部', count: annStats.total, icon: Megaphone },
                  { key: 'GENERAL', label: '通知', count: annStats.general, icon: FileText },
                  { key: 'IMPORTANT', label: '重要', count: annStats.important, icon: AlertCircle },
                  { key: 'URGENT', label: '紧急', count: annStats.urgent, icon: AlertTriangle },
                ].filter(f => f.key === 'ALL' || f.count > 0).map(f => (
                  <button
                    key={f.key}
                    onClick={() => setTypeFilter(f.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-[13px] font-sans transition-all duration-200 ${
                      typeFilter === f.key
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

            {/* Type distribution bar */}
            {annStats.total > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.35 }}
                className="bg-parchment-50 border border-parchment-300/50 p-6"
              >
                <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase mb-4">类型分布</h3>
                <div className="space-y-3">
                  {[
                    { label: '通知', count: annStats.general, color: 'bg-ink-400' },
                    { label: '重要', count: annStats.important, color: 'bg-blue-500' },
                    { label: '紧急', count: annStats.urgent, color: 'bg-red-500' },
                  ].map(item => (
                    <div key={item.label}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[12px] font-sans text-ink-500">{item.label}</span>
                        <span className="text-[11px] font-sans text-ink-400">{item.count}</span>
                      </div>
                      <div className="w-full h-1.5 bg-parchment-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                          style={{ width: `${annStats.total > 0 ? (item.count / annStats.total) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Form modal */}
      <AnimatePresence>
        {showForm && (
          <AnnouncementFormModal
            announcement={editTarget}
            onClose={() => setShowForm(false)}
            onSaved={fetchAnnouncements}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
