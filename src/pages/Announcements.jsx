import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Megaphone, Pin, Clock, Plus, Pen, Trash2, X, Eye, EyeOff } from 'lucide-react'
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
        <div className="w-8 h-px bg-bronze/40 mb-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">标题</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required
              className="auth-input !py-2" placeholder="公告标题" />
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">类型</label>
            <div className="flex gap-2">
              {[{ v: 'GENERAL', l: '通知' }, { v: 'IMPORTANT', l: '重要' }, { v: 'URGENT', l: '紧急' }].map(opt => (
                <button key={opt.v} type="button" onClick={() => setForm({ ...form, type: opt.v })}
                  className={`px-4 py-1.5 text-[12px] font-sans border transition-all duration-300 ${
                    form.type === opt.v ? 'border-bronze bg-bronze/8 text-bronze' : 'border-parchment-300 text-ink-500 hover:border-ink-400'
                  }`}
                >{opt.l}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">内容</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={5} required
              className="w-full px-0 py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans placeholder:text-ink-400 focus:outline-none focus:border-bronze transition-colors duration-300 resize-none"
              placeholder="公告内容..." />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.pinned} onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              className="w-4 h-4 accent-bronze" />
            <span className="text-[13px] font-sans text-ink-600">置顶公告</span>
          </label>

          {error && <p className="text-[13px] text-red-500 font-sans">{error}</p>}

          <div className="pt-2">
            <button type="submit" disabled={loading} className="auth-btn flex items-center justify-center gap-2">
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

  const user = storage.getUser()
  const isAdmin = user?.roles?.includes('ADMIN')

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
    fetchAnnouncements().then(() => {
      announcementApi.markAllRead().then(() => {
        window.dispatchEvent(new CustomEvent('badge:update', { detail: { type: 'announcement', value: 0 } }))
      }).catch(() => {})
    })
  }, [])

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

  return (
    <DashboardLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">系统公告</h2>
            <div className="mt-2 w-10 h-px bg-bronze/40" />
          </div>
          {isAdmin && (
            <button onClick={() => { setEditTarget(null); setShowForm(true) }}
              className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300"
            >
              <Plus size={14} />
              发布公告
            </button>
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

        {/* List */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : announcements.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <Megaphone size={32} className="mx-auto text-ink-300 mb-3" />
            <p className="text-[14px] font-sans text-ink-400">暂无公告</p>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map((ann, idx) => (
              <motion.div key={ann.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="bg-parchment-50 border border-parchment-300/50"
              >
                <div className="p-5 lg:p-6">
                  {/* Header line */}
                  <div className="flex items-center gap-2 mb-3">
                    {ann.pinned === 1 && <Pin size={13} className="text-bronze flex-shrink-0" />}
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

                  {/* Title + Content */}
                  <h3 className="font-display text-lg text-ink-900 mb-2">{ann.title}</h3>
                  <p className="text-[14px] font-sans text-ink-600 leading-relaxed whitespace-pre-wrap">{ann.content}</p>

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
                        disabled={actionLoading === `delete-${ann.id}`}
                        className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-red-200 text-red-500 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
                      ><Trash2 size={12} />删除</button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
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
