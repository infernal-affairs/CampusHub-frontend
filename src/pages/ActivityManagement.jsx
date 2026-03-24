import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Plus, Pen, Trash2, Send, Undo2, X, Clock, MapPin, Users, Download, ClipboardCheck, ImagePlus, HelpCircle } from 'lucide-react'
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
  FINISHED: 'text-ink-500 bg-parchment-200',
}

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function formatDateInput(str) {
  if (!str) return ''
  const d = new Date(str)
  return d.toISOString().slice(0, 16)
}

function ActivityFormModal({ activity, categories, onClose, onSaved }) {
  const isEdit = !!activity
  const [form, setForm] = useState({
    title: activity?.title || '',
    description: activity?.description || '',
    categoryId: activity?.categoryId || '',
    location: activity?.location || '',
    maxParticipants: activity?.maxParticipants || 0,
    startTime: formatDateInput(activity?.startTime) || '',
    endTime: formatDateInput(activity?.endTime) || '',
    registrationDeadline: formatDateInput(activity?.registrationDeadline) || '',
    posterUrl: activity?.posterUrl || '',
    questions: activity?.questions?.map(q => q.questionText) || [],
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setError('请上传图片文件'); return }
    if (file.size > 10 * 1024 * 1024) { setError('图片大小不能超过10MB'); return }
    setUploading(true)
    setError('')
    try {
      const { data: res } = await activityApi.uploadPoster(file)
      if (res.code === 200) {
        setForm(prev => ({ ...prev, posterUrl: res.data.url }))
      } else { setError(res.message) }
    } catch (err) { setError('海报上传失败') }
    finally { setUploading(false) }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const payload = {
        ...form,
        maxParticipants: Number(form.maxParticipants),
        startTime: form.startTime ? new Date(form.startTime).toISOString() : null,
        endTime: form.endTime ? new Date(form.endTime).toISOString() : null,
        registrationDeadline: form.registrationDeadline ? new Date(form.registrationDeadline).toISOString() : null,
        posterUrl: form.posterUrl || null,
        questions: form.questions.filter(q => q.trim()),
      }
      const { data: res } = isEdit
        ? await activityApi.update(activity.id, payload)
        : await activityApi.create(payload)
      if (res.code === 200) { onSaved(); onClose() }
      else setError(res.message)
    } catch (err) {
      setError(err.response?.data?.message || '操作失败')
    } finally { setLoading(false) }
  }

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="bg-parchment-50 w-full max-w-[560px] max-h-[85vh] overflow-y-auto p-8 shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
          <X size={18} />
        </button>

        <h3 className="font-display text-xl text-ink-900 mb-1">{isEdit ? '编辑活动' : '创建活动'}</h3>
        <div className="w-8 h-px bg-bronze/40 mb-6" />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">活动名称</label>
            <input value={form.title} onChange={update('title')} required
              className="auth-input !py-2" placeholder="请输入活动名称" />
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">活动分类</label>
            <select value={form.categoryId} onChange={update('categoryId')} required
              className="w-full py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans focus:outline-none focus:border-bronze transition-colors duration-300 appearance-none cursor-pointer"
            >
              <option value="">请选择分类</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">活动地点</label>
            <input value={form.location} onChange={update('location')}
              className="auth-input !py-2" placeholder="活动举办地点" />
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">最大人数</label>
            <input type="number" value={form.maxParticipants} onChange={update('maxParticipants')} min="0"
              className="auth-input !py-2" placeholder="0 表示不限人数" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-sans text-ink-400 mb-1">开始时间</label>
              <input type="datetime-local" value={form.startTime} onChange={update('startTime')} required
                className="auth-input !py-2" />
            </div>
            <div>
              <label className="block text-[11px] font-sans text-ink-400 mb-1">结束时间</label>
              <input type="datetime-local" value={form.endTime} onChange={update('endTime')} required
                className="auth-input !py-2" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">报名截止</label>
            <input type="datetime-local" value={form.registrationDeadline} onChange={update('registrationDeadline')}
              className="auth-input !py-2" />
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">活动海报</label>
            <div className="flex items-center gap-4">
              {form.posterUrl ? (
                <div className="relative w-24 h-24 border border-parchment-300/50 overflow-hidden">
                  <img src={form.posterUrl} alt="海报" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setForm(prev => ({ ...prev, posterUrl: '' }))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 flex items-center justify-center bg-ink-900/60 text-parchment-50 hover:bg-red-600 transition-colors">
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <label className="w-24 h-24 flex flex-col items-center justify-center border border-dashed border-parchment-400 text-ink-400 hover:text-bronze hover:border-bronze cursor-pointer transition-colors">
                  {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
                  <span className="text-[10px] mt-1">{uploading ? '上传中...' : '上传海报'}</span>
                  <input type="file" accept="image/*" onChange={handlePosterUpload} className="hidden" disabled={uploading} />
                </label>
              )}
              <p className="text-[11px] font-sans text-ink-400">支持 JPG/PNG，不超过 10MB</p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1">活动详情</label>
            <textarea value={form.description} onChange={update('description')} rows={4}
              className="w-full px-0 py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans placeholder:text-ink-400 focus:outline-none focus:border-bronze transition-colors duration-300 resize-none"
              placeholder="详细描述活动内容..." />
          </div>

          {/* 报名筛选问题 */}
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-1 flex items-center gap-1">
              <HelpCircle size={12} /> 报名筛选问题（可选）
            </label>
            <p className="text-[11px] font-sans text-ink-400 mb-2">设置后，报名者需回答这些问题，您可在报名审核中查看回答</p>
            {form.questions.map((q, i) => (
              <div key={i} className="flex items-center gap-2 mb-2">
                <span className="text-[11px] font-sans text-ink-400 w-4 text-right">{i + 1}.</span>
                <input
                  value={q}
                  onChange={(e) => {
                    const qs = [...form.questions]
                    qs[i] = e.target.value
                    setForm({ ...form, questions: qs })
                  }}
                  className="auth-input !py-1.5 flex-1"
                  placeholder={`问题 ${i + 1}`}
                />
                <button type="button" onClick={() => {
                  const qs = form.questions.filter((_, j) => j !== i)
                  setForm({ ...form, questions: qs })
                }} className="text-ink-400 hover:text-red-500 transition-colors">
                  <X size={14} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setForm({ ...form, questions: [...form.questions, ''] })}
              className="text-[12px] font-sans text-bronze hover:text-bronze/80 transition-colors flex items-center gap-1 mt-1">
              <Plus size={12} /> 添加问题
            </button>
          </div>

          {error && <p className="text-[13px] text-red-500 font-sans">{error}</p>}

          <div className="pt-2">
            <button type="submit" disabled={loading} className="auth-btn flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? '保存中...' : isEdit ? '保存修改' : '创建活动'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

function CheckinPanel({ activityId, onClose }) {
  const [studentNo, setStudentNo] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [regs, setRegs] = useState([])
  const [regLoading, setRegLoading] = useState(true)

  const fetchRegs = async () => {
    try {
      const { data: res } = await activityApi.getRegistrations(activityId)
      if (res.code === 200) setRegs(res.data || [])
    } catch (e) { /* ignore */ }
    finally { setRegLoading(false) }
  }

  useEffect(() => { fetchRegs() }, [activityId])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const handleCodeCheckin = async (e) => {
    e.preventDefault()
    if (!code) return
    setLoading(true)
    try {
      const { data: res } = await activityApi.checkinByCode(activityId, code)
      if (res.code === 200) { showMsg('签到成功！'); setCode(''); fetchRegs() }
      else showMsg(res.message, 'error')
    } catch (err) { showMsg(err.response?.data?.message || '签到失败', 'error') }
    finally { setLoading(false) }
  }

  const handleStudentCheckin = async (e) => {
    e.preventDefault()
    if (!studentNo) return
    setLoading(true)
    try {
      const { data: res } = await activityApi.checkinByStudentNo(activityId, studentNo)
      if (res.code === 200) { showMsg('签到成功！'); setStudentNo(''); fetchRegs() }
      else showMsg(res.message, 'error')
    } catch (err) { showMsg(err.response?.data?.message || '签到失败', 'error') }
    finally { setLoading(false) }
  }

  const handleExport = async () => {
    try {
      const res = await activityApi.exportRegistrations(activityId)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `registrations_${activityId}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (e) { showMsg('导出失败', 'error') }
  }

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-ink-900/30 z-[60]" onClick={onClose} />
      <motion.div
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="fixed right-0 inset-y-0 w-full max-w-[480px] bg-parchment-50 z-[61] shadow-2xl flex flex-col"
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-parchment-300/60">
          <h3 className="font-display text-lg text-ink-900">签到管理</h3>
          <div className="flex items-center gap-2">
            <button onClick={handleExport}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-bronze hover:border-bronze transition-all duration-300"
            >
              <Download size={12} />
              导出CSV
            </button>
            <button onClick={onClose} className="text-ink-400 hover:text-ink-700 transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {msg.text && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              className={`px-6 py-2.5 text-[13px] font-sans ${msg.type === 'error' ? 'text-red-600 bg-red-50/80' : 'text-green-700 bg-green-50/80'}`}
            >
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Code checkin */}
          <div>
            <h4 className="text-[11px] font-sans text-ink-400 mb-3">验证码签到</h4>
            <form onSubmit={handleCodeCheckin} className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="输入签到码"
                className="flex-1 auth-input !py-2" />
              <button type="submit" disabled={loading}
                className="px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40"
              >确认</button>
            </form>
          </div>

          {/* Student No checkin */}
          <div>
            <h4 className="text-[11px] font-sans text-ink-400 mb-3">学号补签</h4>
            <form onSubmit={handleStudentCheckin} className="flex gap-2">
              <input value={studentNo} onChange={(e) => setStudentNo(e.target.value)} placeholder="输入学号"
                className="flex-1 auth-input !py-2" />
              <button type="submit" disabled={loading}
                className="px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40"
              >确认</button>
            </form>
          </div>

          {/* Registration list */}
          <div>
            <h4 className="text-[11px] font-sans text-ink-400 mb-3">报名列表</h4>
            {regLoading ? (
              <div className="flex justify-center py-8"><Loader2 size={18} className="animate-spin text-bronze" /></div>
            ) : regs.length === 0 ? (
              <p className="text-[13px] font-sans text-ink-400 py-4">暂无报名</p>
            ) : (
              <div className="border border-parchment-300/50 divide-y divide-parchment-300/40">
                {regs.map((r, idx) => (
                  <div key={idx} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-[13px] font-sans text-ink-800">{r.username || r.studentNo || '-'}</p>
                      <p className="text-[11px] font-sans text-ink-400">{r.studentNo || ''}</p>
                    </div>
                    <span className={`px-2 py-0.5 text-[11px] font-sans ${
                      r.checkedIn ? 'text-green-700 bg-green-50' : 'text-ink-400 bg-parchment-200'
                    }`}>
                      {r.checkedIn ? '已签到' : '未签到'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </>
  )
}

export default function ActivityManagement() {
  const [activities, setActivities] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [checkinTarget, setCheckinTarget] = useState(null)
  const [actionLoading, setActionLoading] = useState('')
  const [msg, setMsg] = useState({ text: '', type: '' })

  const fetchActivities = useCallback(async () => {
    setLoading(true)
    try {
      const { data: res } = await activityApi.getMyActivities()
      if (res.code === 200) setActivities(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  const fetchCategories = async () => {
    try {
      const { data: res } = await activityApi.listCategories()
      if (res.code === 200) setCategories(res.data || [])
    } catch (e) { /* ignore */ }
  }

  useEffect(() => { fetchActivities(); fetchCategories() }, [fetchActivities])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const handleSubmit = async (id) => {
    setActionLoading(`submit-${id}`)
    try {
      const { data: res } = await activityApi.submit(id)
      if (res.code === 200) { showMsg('已提交审核'); fetchActivities() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const handleWithdraw = async (id) => {
    setActionLoading(`withdraw-${id}`)
    try {
      const { data: res } = await activityApi.withdraw(id)
      if (res.code === 200) { showMsg('已撤回'); fetchActivities() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const handleDelete = async (id) => {
    if (!confirm('确认删除此活动？')) return
    setActionLoading(`delete-${id}`)
    try {
      const { data: res } = await activityApi.remove(id)
      if (res.code === 200) { showMsg('已删除'); fetchActivities() }
      else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl">
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">活动管理</h2>
            <div className="mt-2 w-10 h-px bg-bronze/40" />
          </div>
          <button onClick={() => { setEditTarget(null); setShowForm(true) }}
            className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300"
          >
            <Plus size={14} />
            创建活动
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

        {/* Activities list */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : activities.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <p className="text-[14px] font-sans text-ink-400">暂无活动，点击上方按钮创建</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activities.map((act, idx) => (
              <motion.div key={act.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.03 }}
                className="bg-parchment-50 border border-parchment-300/50"
              >
                <div className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-display text-lg text-ink-900 truncate">{act.title}</h3>
                        <span className={`flex-shrink-0 px-2 py-0.5 text-[11px] font-sans ${STATUS_COLOR[act.status] || 'text-ink-500 bg-parchment-200'}`}>
                          {STATUS_LABEL[act.status] || act.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-[12px] font-sans text-ink-400">
                        <span className="flex items-center gap-1"><Clock size={12} />{formatDate(act.startTime)}</span>
                        <span className="flex items-center gap-1"><MapPin size={12} />{act.location || '-'}</span>
                        <span className="flex items-center gap-1"><Users size={12} />{act.currentParticipants || 0}{act.maxParticipants > 0 ? `/${act.maxParticipants}` : ''}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                      {act.status === 'DRAFT' && (
                        <>
                          <button onClick={() => { setEditTarget(act); setShowForm(true) }}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:border-ink-400 hover:text-ink-700 transition-all duration-300"
                          ><Pen size={12} />编辑</button>
                          <button onClick={() => handleSubmit(act.id)} disabled={actionLoading === `submit-${act.id}`}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-bronze/40 text-bronze hover:bg-bronze/5 transition-all duration-300 disabled:opacity-40"
                          >{actionLoading === `submit-${act.id}` ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}提交审核</button>
                          <button onClick={() => handleDelete(act.id)} disabled={actionLoading === `delete-${act.id}`}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-red-200 text-red-500 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
                          ><Trash2 size={12} />删除</button>
                        </>
                      )}
                      {act.status === 'PENDING_AUDIT' && (
                        <button onClick={() => handleWithdraw(act.id)} disabled={actionLoading === `withdraw-${act.id}`}
                          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:border-ink-400 transition-all duration-300 disabled:opacity-40"
                        >{actionLoading === `withdraw-${act.id}` ? <Loader2 size={12} className="animate-spin" /> : <Undo2 size={12} />}撤回</button>
                      )}
                      {act.status === 'REJECTED' && (
                        <>
                          <button onClick={() => { setEditTarget(act); setShowForm(true) }}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:border-ink-400 hover:text-ink-700 transition-all duration-300"
                          ><Pen size={12} />修改</button>
                          <button onClick={() => handleDelete(act.id)} disabled={actionLoading === `delete-${act.id}`}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-red-200 text-red-500 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
                          ><Trash2 size={12} />删除</button>
                        </>
                      )}
                      {['APPROVED', 'IN_PROGRESS', 'REGISTRATION_CLOSED'].includes(act.status) && (
                        <>
                          <button onClick={() => setCheckinTarget(act.id)}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-bronze/40 text-bronze hover:bg-bronze/5 transition-all duration-300"
                          ><ClipboardCheck size={12} />签到管理</button>
                          <button onClick={() => handleWithdraw(act.id)} disabled={actionLoading === `withdraw-${act.id}`}
                            className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-orange-200 text-orange-500 hover:bg-orange-50 transition-all duration-300 disabled:opacity-40"
                          >{actionLoading === `withdraw-${act.id}` ? <Loader2 size={12} className="animate-spin" /> : <Undo2 size={12} />}下架</button>
                        </>
                      )}
                      {['FINISHED', 'CANCELLED'].includes(act.status) && (
                        <button onClick={() => handleDelete(act.id)} disabled={actionLoading === `delete-${act.id}`}
                          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-red-200 text-red-500 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
                        ><Trash2 size={12} />删除</button>
                      )}
                    </div>
                  </div>

                  {/* Reject reason */}
                  {act.status === 'REJECTED' && act.rejectReason && (
                    <div className="mt-3 px-3 py-2 border border-red-200/60 bg-red-50/30">
                      <span className="text-[11px] font-sans text-red-500">驳回原因：</span>
                      <span className="text-[12px] font-sans text-red-600">{act.rejectReason}</span>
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
          <ActivityFormModal
            activity={editTarget}
            categories={categories}
            onClose={() => setShowForm(false)}
            onSaved={fetchActivities}
          />
        )}
      </AnimatePresence>

      {/* Checkin panel */}
      <AnimatePresence>
        {checkinTarget && (
          <CheckinPanel activityId={checkinTarget} onClose={() => setCheckinTarget(null)} />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
