import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Plus, Pen, Trash2, ToggleLeft, ToggleRight, X, Tag } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'

function CategoryFormModal({ category, onClose, onSaved }) {
  const isEdit = !!category
  const [form, setForm] = useState({
    name: category?.name || '',
    description: category?.description || '',
    sortOrder: category?.sortOrder || 0,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = { ...form, sortOrder: Number(form.sortOrder) }
      const { data: res } = isEdit
        ? await activityApi.updateCategory(category.id, payload)
        : await activityApi.createCategory(payload)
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
        className="bg-parchment-50 w-full max-w-[400px] p-8 shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
          <X size={18} />
        </button>

        <h3 className="font-display text-xl text-ink-900 mb-1">{isEdit ? '编辑分类' : '新建分类'}</h3>
        <div className="w-8 h-px bg-bronze/40 mb-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">分类名称</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
              className="auth-input !py-2" placeholder="例如：学术讲座" />
          </div>
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">描述</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="auth-input !py-2" placeholder="简要描述" />
          </div>
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">排序</label>
            <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              className="auth-input !py-2" placeholder="越小越靠前" />
          </div>

          {error && <p className="text-[13px] text-red-500 font-sans">{error}</p>}

          <div className="pt-2">
            <button type="submit" disabled={loading} className="auth-btn flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? '保存中...' : isEdit ? '保存修改' : '创建分类'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

export default function CategoryManagement() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [actionLoading, setActionLoading] = useState('')
  const [msg, setMsg] = useState({ text: '', type: '' })

  const fetchCategories = async () => {
    setLoading(true)
    try {
      const { data: res } = await activityApi.listCategories()
      if (res.code === 200) setCategories(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchCategories() }, [])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const handleDelete = async (cat) => {
    if (!window.confirm(`确定要删除分类「${cat.name}」吗？`)) return
    setActionLoading(`del-${cat.id}`)
    try {
      const { data: res } = await activityApi.deleteCategory(cat.id)
      if (res.code === 200) { showMsg('已删除'); fetchCategories() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '删除失败', 'error') }
    finally { setActionLoading('') }
  }

  const handleToggle = async (cat) => {
    setActionLoading(`toggle-${cat.id}`)
    try {
      const { data: res } = await activityApi.toggleCategory(cat.id, cat.enabled !== 1)
      if (res.code === 200) { showMsg(cat.enabled ? '已禁用' : '已启用'); fetchCategories() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl">
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">分类管理</h2>
            <div className="mt-2 w-10 h-px bg-bronze/40" />
          </div>
          <button onClick={() => { setEditTarget(null); setShowForm(true) }}
            className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300"
          >
            <Plus size={14} />
            新建分类
          </button>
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

        {/* Table */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : categories.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <Tag size={32} className="mx-auto text-ink-300 mb-3" />
            <p className="text-[14px] font-sans text-ink-400">暂无分类</p>
          </div>
        ) : (
          <div className="bg-parchment-50 border border-parchment-300/50 overflow-hidden">
            <div className="hidden md:grid grid-cols-[1fr_1fr_0.4fr_0.3fr_0.5fr] gap-4 px-6 py-3 border-b border-parchment-300/60 bg-parchment-100/50">
              {['名称', '描述', '排序', '状态', '操作'].map(h => (
                <span key={h} className="text-[11px] font-sans text-ink-400">{h}</span>
              ))}
            </div>

            <div className="divide-y divide-parchment-300/40">
              {categories.map((cat, idx) => (
                <motion.div key={cat.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  className="grid grid-cols-1 md:grid-cols-[1fr_1fr_0.4fr_0.3fr_0.5fr] gap-2 md:gap-4 px-6 py-4 hover:bg-parchment-100/50 transition-colors"
                >
                  <div className="flex items-center">
                    <span className="text-[14px] font-sans text-ink-800 font-medium">{cat.name}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-[13px] font-sans text-ink-500 truncate">{cat.description || '-'}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-[13px] font-sans text-ink-500">{cat.sortOrder}</span>
                  </div>
                  <div className="flex items-center">
                    <span className={`px-2 py-0.5 text-[11px] font-sans ${cat.enabled === 1 ? 'text-green-700 bg-green-50' : 'text-ink-400 bg-parchment-200'}`}>
                      {cat.enabled === 1 ? '启用' : '禁用'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => { setEditTarget(cat); setShowForm(true) }}
                      className="p-1.5 text-ink-400 hover:text-ink-700 transition-colors" title="编辑"
                    ><Pen size={13} /></button>
                    <button onClick={() => handleToggle(cat)}
                      disabled={actionLoading === `toggle-${cat.id}`}
                      className="p-1.5 text-ink-400 hover:text-bronze transition-colors disabled:opacity-40" title="切换状态"
                    >
                      {actionLoading === `toggle-${cat.id}` ? <Loader2 size={13} className="animate-spin" /> :
                        cat.enabled === 1 ? <ToggleRight size={16} className="text-green-600" /> : <ToggleLeft size={16} />}
                    </button>
                    <button onClick={() => handleDelete(cat)}
                      disabled={actionLoading === `del-${cat.id}`}
                      className="p-1.5 text-ink-400 hover:text-red-500 transition-colors disabled:opacity-40" title="删除"
                    >
                      {actionLoading === `del-${cat.id}` ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Form modal */}
      <AnimatePresence>
        {showForm && (
          <CategoryFormModal
            category={editTarget}
            onClose={() => setShowForm(false)}
            onSaved={fetchCategories}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
