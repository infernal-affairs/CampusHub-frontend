import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, MapPin, Clock, Users, Star, ArrowLeft, Copy, Check, X, Download, HelpCircle, MessageCircle, Send, ChevronDown, ChevronUp, Trash2, FileText } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'
import { storage } from '../utils/storage'

const STATUS_LABEL = {
  DRAFT: '草稿', PENDING_AUDIT: '待审核', APPROVED: '报名中',
  REJECTED: '已驳回', REGISTRATION_CLOSED: '报名截止',
  IN_PROGRESS: '进行中', FINISHED: '已结束', CANCELLED: '已取消',
}
const STATUS_COLOR = {
  APPROVED: 'text-green-700 bg-green-50',
  IN_PROGRESS: 'text-blue-600 bg-blue-50',
  FINISHED: 'text-ink-500 bg-parchment-200',
  REJECTED: 'text-red-600 bg-red-50',
  PENDING_AUDIT: 'text-yellow-600 bg-yellow-50',
}

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function FeedbackModal({ activityId, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data: res } = await activityApi.submitFeedback(activityId, { rating, comment })
      if (res.code === 200) { onSubmitted(); onClose() }
      else setError(res.message)
    } catch (err) {
      setError(err.response?.data?.message || '提交失败')
    } finally { setLoading(false) }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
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
        <h3 className="font-display text-xl text-ink-900 mb-1">活动评价</h3>
        <div className="w-8 h-px bg-accent/40 mb-6" />

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-3">评分</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map(s => (
                <button key={s} type="button" onClick={() => setRating(s)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star size={24} strokeWidth={1.5}
                    className={s <= rating ? 'fill-accent text-accent' : 'text-parchment-400'}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-sans text-ink-400 mb-2">评价内容</label>
            <textarea
              value={comment} onChange={(e) => setComment(e.target.value)}
              rows={3} placeholder="分享你的体验..."
              className="w-full px-0 py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans placeholder:text-ink-400 focus:outline-none focus:border-accent transition-colors duration-300 resize-none"
            />
          </div>
          {error && <p className="text-[13px] text-red-500 font-sans">{error}</p>}
          <button type="submit" disabled={loading} className="form-btn flex items-center justify-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}
            {loading ? '提交中...' : '提交评价'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  )
}

export default function ActivityDetail() {
  const { id } = useParams()
  const [activity, setActivity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [regLoading, setRegLoading] = useState(false)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [feedbackList, setFeedbackList] = useState([])
  const [feedbackStats, setFeedbackStats] = useState(null)
  const [showFeedback, setShowFeedback] = useState(false)
  const [checkinCode, setCheckinCode] = useState(null)
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [showRegModal, setShowRegModal] = useState(false)
  const [regAnswers, setRegAnswers] = useState({})
  const [regStatus, setRegStatus] = useState(null)
  const [qaList, setQaList] = useState([])
  const [qaInput, setQaInput] = useState('')
  const [qaLoading, setQaLoading] = useState(false)
  const [expandedQ, setExpandedQ] = useState(null)
  const [replies, setReplies] = useState({})
  const [replyInputs, setReplyInputs] = useState({})
  const [summary, setSummary] = useState(null)

  const user = storage.getUser()

  const fetchActivity = async () => {
    try {
      const { data: res } = await activityApi.getDetail(id)
      if (res.code === 200) setActivity(res.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const fetchFeedback = async () => {
    try {
      const [fbRes, stRes] = await Promise.all([
        activityApi.getFeedback(id),
        activityApi.getFeedbackStats(id),
      ])
      if (fbRes.data.code === 200) setFeedbackList(fbRes.data.data || [])
      if (stRes.data.code === 200) setFeedbackStats(stRes.data.data)
    } catch (e) { /* ignore */ }
  }

  const fetchRegStatus = async () => {
    try {
      const { data: res } = await activityApi.getMyRegistrations()
      if (res.code === 200) {
        const myReg = (res.data || []).find(r => String(r.activityId) === String(id))
        if (myReg) {
          setRegStatus(myReg.status)
          if (myReg.status === 'REGISTERED') {
            setCheckinCode(myReg.checkinCode)
          }
        } else {
          setRegStatus(null)
          setCheckinCode(null)
        }
      }
    } catch (e) { /* not registered */ }
  }

  const fetchQa = useCallback(async () => {
    try {
      const { data: res } = await activityApi.getQaList(id)
      if (res.code === 200) setQaList(res.data || [])
    } catch (e) { /* ignore */ }
  }, [id])

  const fetchReplies = async (questionId) => {
    try {
      const { data: res } = await activityApi.getReplies(id, questionId)
      if (res.code === 200) setReplies(prev => ({ ...prev, [questionId]: res.data || [] }))
    } catch (e) { /* ignore */ }
  }

  const handleAskQuestion = async () => {
    if (!qaInput.trim() || qaLoading) return
    setQaLoading(true)
    try {
      const { data: res } = await activityApi.askQuestion(id, qaInput.trim())
      if (res.code === 200) { setQaInput(''); fetchQa() }
      else showMsg(res.message, 'error')
    } catch (e) { console.error(e) }
    finally { setQaLoading(false) }
  }

  const handleReply = async (questionId) => {
    const text = (replyInputs[questionId] || '').trim()
    if (!text) return
    try {
      const { data: res } = await activityApi.replyQuestion(id, questionId, text)
      if (res.code === 200) {
        setReplyInputs(prev => ({ ...prev, [questionId]: '' }))
        fetchReplies(questionId)
        fetchQa()
      }
    } catch (e) { console.error(e) }
  }

  const handleDeleteQa = async (qaId) => {
    try {
      const { data: res } = await activityApi.deleteQa(id, qaId)
      if (res.code === 200) { fetchQa() }
    } catch (e) { console.error(e) }
  }

  const fetchSummary = async () => {
    try {
      const { data: res } = await activityApi.getSummary(id)
      if (res.code === 200 && res.data) setSummary(res.data)
    } catch (e) { /* no summary */ }
  }

  useEffect(() => { fetchActivity(); fetchFeedback(); fetchRegStatus(); fetchQa(); fetchSummary() }, [id, fetchQa])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const handleRegister = async () => {
    // If activity has questions, show modal first
    if (activity?.questions?.length > 0 && !showRegModal) {
      setRegAnswers({})
      setShowRegModal(true)
      return
    }
    setRegLoading(true)
    try {
      const payload = activity?.questions?.length > 0
        ? { answers: activity.questions.map(q => ({ questionId: q.id, answerText: regAnswers[q.id] || '' })) }
        : null
      const { data: res } = await activityApi.register(id, payload)
      if (res.code === 200) {
        showMsg('报名已提交，请等待组织者审核')
        setRegStatus('PENDING_REVIEW')
        setShowRegModal(false)
        fetchActivity()
      } else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '报名失败', 'error') }
    finally { setRegLoading(false) }
  }

  const handleCancel = async () => {
    setRegLoading(true)
    try {
      const { data: res } = await activityApi.cancelRegister(id)
      if (res.code === 200) {
        showMsg('已取消报名')
        setCheckinCode(null)
        setRegStatus(null)
        fetchActivity()
      } else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setRegLoading(false) }
  }

  const handleCopy = () => {
    if (checkinCode) {
      navigator.clipboard.writeText(checkinCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const exportPoster = async (act) => {
    setExporting(true)
    try {
      const W = 800, H = 1120
      const canvas = document.createElement('canvas')
      canvas.width = W
      canvas.height = H
      const ctx = canvas.getContext('2d')

      // Draw background image or fallback gradient
      if (act.posterUrl) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        await new Promise((resolve, reject) => {
          img.onload = resolve
          img.onerror = reject
          img.src = act.posterUrl
        })
        ctx.drawImage(img, 0, 0, W, H)
        // Dark overlay for readability
        ctx.fillStyle = 'rgba(0,0,0,0.45)'
        ctx.fillRect(0, 0, W, H)
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H)
        grad.addColorStop(0, '#1a1a2e')
        grad.addColorStop(1, '#16213e')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, W, H)
      }

      // Decorative border
      ctx.strokeStyle = 'rgba(205,175,125,0.6)'
      ctx.lineWidth = 2
      ctx.strokeRect(30, 30, W - 60, H - 60)
      ctx.strokeRect(36, 36, W - 72, H - 72)

      // Top label
      ctx.fillStyle = 'rgba(205,175,125,0.9)'
      ctx.font = '600 16px "Noto Sans SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('—— 活 动 通 知 ——', W / 2, 80)

      // Title
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '700 32px "Noto Sans SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      const titleLines = wrapText(ctx, act.title, W - 140, 32)
      let ty = 140
      titleLines.forEach(line => { ctx.fillText(line, W / 2, ty); ty += 44 })

      // Divider
      ty += 10
      ctx.strokeStyle = 'rgba(205,175,125,0.5)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(100, ty)
      ctx.lineTo(W - 100, ty)
      ctx.stroke()
      ty += 30

      // Content area with horizontal lines (letter style)
      const fmtDate = (s) => s ? new Date(s).toLocaleString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'

      const infoItems = [
        ['举办单位', act.department || '校园活动组织方'],
        ['活动时间', `${fmtDate(act.startTime)} 至 ${fmtDate(act.endTime)}`],
        ['活动地点', act.location || '待定'],
        ['活动分类', act.categoryName || '综合活动'],
        ['报名人数', `${act.currentParticipants || 0}${act.maxParticipants > 0 ? ' / ' + act.maxParticipants : ''} 人`],
      ]

      ctx.textAlign = 'left'
      ctx.font = '400 17px "Noto Sans SC", "Microsoft YaHei", sans-serif'

      infoItems.forEach(([label, value]) => {
        // Horizontal letter line
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(70, ty + 6)
        ctx.lineTo(W - 70, ty + 6)
        ctx.stroke()

        ctx.fillStyle = 'rgba(205,175,125,0.9)'
        ctx.font = '600 15px "Noto Sans SC", "Microsoft YaHei", sans-serif'
        ctx.fillText(label, 80, ty)

        ctx.fillStyle = '#FFFFFF'
        ctx.font = '400 15px "Noto Sans SC", "Microsoft YaHei", sans-serif'
        const valLines = wrapText(ctx, value, W - 260, 15)
        valLines.forEach((vl, vi) => { ctx.fillText(vl, 200, ty + vi * 22); })
        ty += Math.max(valLines.length * 22, 22) + 16
      })

      // Description section
      ty += 10
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(70, ty)
      ctx.lineTo(W - 70, ty)
      ctx.stroke()
      ty += 25

      ctx.fillStyle = 'rgba(205,175,125,0.9)'
      ctx.font = '600 15px "Noto Sans SC", "Microsoft YaHei", sans-serif'
      ctx.fillText('活动简介', 80, ty)
      ty += 28

      if (act.description) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)'
        ctx.font = '400 14px "Noto Sans SC", "Microsoft YaHei", sans-serif'
        const descLines = wrapText(ctx, act.description.substring(0, 300), W - 160, 14)
        descLines.slice(0, 8).forEach(line => {
          // Letter line behind text
          ctx.strokeStyle = 'rgba(255,255,255,0.08)'
          ctx.beginPath()
          ctx.moveTo(70, ty + 4)
          ctx.lineTo(W - 70, ty + 4)
          ctx.stroke()
          ctx.fillText(line, 80, ty)
          ty += 24
        })
      }

      // Call to action
      ty = Math.max(ty + 30, H - 130)
      ctx.fillStyle = 'rgba(205,175,125,0.9)'
      ctx.font = '600 20px "Noto Sans SC", "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('欢迎同学们踊跃参与！', W / 2, ty)

      // Footer
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.font = '400 12px "Noto Sans SC", "Microsoft YaHei", sans-serif'
      ctx.fillText('CampusHub 校园活动管理平台', W / 2, H - 50)

      // Download
      const link = document.createElement('a')
      link.download = `活动海报_${act.title}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (err) {
      console.error('Export poster failed:', err)
      showMsg('海报导出失败', 'error')
    } finally { setExporting(false) }
  }

  function wrapText(ctx, text, maxWidth, fontSize) {
    const lines = []
    let line = ''
    for (const ch of text) {
      if (ch === '\n') { lines.push(line); line = ''; continue }
      const testLine = line + ch
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lines.push(line)
        line = ch
      } else { line = testLine }
    }
    if (line) lines.push(line)
    return lines
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-accent" />
        </div>
      </DashboardLayout>
    )
  }

  if (!activity) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center">
          <p className="text-[14px] font-sans text-ink-400">活动不存在</p>
        </div>
      </DashboardLayout>
    )
  }

  const a = activity

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto">
        {/* Back */}
        <Link to="/dashboard/activities" className="inline-flex items-center gap-1.5 text-[13px] font-sans text-ink-500 hover:text-accent transition-colors mb-6">
          <ArrowLeft size={15} />
          返回活动列表
        </Link>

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

        {/* Main card */}
        <div className="bg-parchment-50 border border-parchment-300/50">
          {/* Poster image */}
          {a.posterUrl && (
            <div className="w-full h-48 sm:h-64 lg:h-72 overflow-hidden">
              <img src={a.posterUrl} alt={a.title} className="w-full h-full object-cover" />
            </div>
          )}

          <div className="p-6 lg:p-8">
            {/* Category + Status */}
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-sans text-ink-400">
                {a.categoryName || '未分类'}
              </span>
              <span className={`px-2.5 py-0.5 text-[11px] font-sans ${STATUS_COLOR[a.status] || 'text-ink-500 bg-parchment-200'}`}>
                {STATUS_LABEL[a.status] || a.status}
              </span>
            </div>

            {/* Title */}
            <h1 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight mb-2">
              {a.title}
            </h1>
            <div className="w-10 h-px bg-accent/40 mb-6" />

            {/* Meta grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="flex items-center gap-2.5 text-[13px] font-sans text-ink-600">
                <Clock size={15} strokeWidth={1.5} className="text-ink-400" />
                <div>
                  <p>{formatDate(a.startTime)}</p>
                  <p className="text-[12px] text-ink-400">至 {formatDate(a.endTime)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-[13px] font-sans text-ink-600">
                <MapPin size={15} strokeWidth={1.5} className="text-ink-400" />
                <span>{a.location || '-'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[13px] font-sans text-ink-600">
                <Users size={15} strokeWidth={1.5} className="text-ink-400" />
                <span>{a.currentParticipants || 0}{a.maxParticipants > 0 ? ` / ${a.maxParticipants}` : ''} 人报名</span>
              </div>
            </div>

            {/* Description */}
            <div className="pt-5 border-t border-parchment-300/40">
              <h3 className="text-[11px] font-sans text-ink-400 mb-3">活动详情</h3>
              <p className="text-[14px] font-sans text-ink-700 leading-relaxed whitespace-pre-wrap">
                {a.description || '暂无详情'}
              </p>
            </div>
          </div>

          {/* Action bar */}
          <div className="px-6 lg:px-8 py-4 border-t border-parchment-300/40 bg-parchment-100/30 flex flex-wrap items-center gap-3">
            {a.status === 'APPROVED' && (
              <>
                {regStatus === 'REGISTERED' ? (
                  <button onClick={handleCancel} disabled={regLoading}
                    className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-red-200 text-red-600 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
                  >
                    {regLoading && <Loader2 size={13} className="animate-spin" />}
                    取消报名
                  </button>
                ) : regStatus === 'PENDING_REVIEW' ? (
                  <>
                    <span className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans text-yellow-600 bg-yellow-50 border border-yellow-200">
                      <Clock size={13} /> 报名审核中
                    </span>
                    <button onClick={handleCancel} disabled={regLoading}
                      className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-red-200 text-red-600 hover:bg-red-50 transition-all duration-300 disabled:opacity-40"
                    >
                      {regLoading && <Loader2 size={13} className="animate-spin" />}
                      撤回报名
                    </button>
                  </>
                ) : (
                  <button onClick={handleRegister} disabled={regLoading}
                    className="flex items-center gap-1.5 px-5 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300 disabled:opacity-40"
                  >
                    {regLoading && <Loader2 size={13} className="animate-spin" />}
                    立即报名
                  </button>
                )}
              </>
            )}

            <button onClick={() => setShowFeedback(true)}
              className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-parchment-300 text-ink-500 hover:border-accent hover:text-accent transition-all duration-300"
            >
              <Star size={13} />
              评价活动
            </button>

            <button onClick={() => exportPoster(a)} disabled={exporting}
              className="flex items-center gap-1.5 px-4 py-2 text-[12px] font-sans border border-accent/40 text-accent hover:bg-accent/5 transition-all duration-300 disabled:opacity-40"
            >
              {exporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
              导出活动海报
            </button>
          </div>
        </div>

        {/* Checkin code card */}
        {checkinCode && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="mt-5 bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-3">签到验证码</h3>
            <div className="flex items-center gap-3">
              <span className="font-display text-2xl text-accent tracking-[0.15em] font-medium">
                {checkinCode}
              </span>
              <button onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-accent hover:border-accent transition-all duration-300"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? '已复制' : '复制'}
              </button>
            </div>
            <p className="mt-2 text-[12px] font-sans text-ink-400">活动签到时出示此验证码给组织者</p>
          </motion.div>
        )}

        {/* Q&A Section */}
        <div className="mt-5 bg-parchment-50 border border-parchment-300/50 p-6 lg:p-8">
          <div className="flex items-center gap-2 mb-4">
            <MessageCircle size={15} className="text-ink-400" />
            <h3 className="text-[11px] font-sans text-ink-400">活动问答 ({qaList.length})</h3>
          </div>

          {/* Ask question input */}
          <div className="flex gap-2 mb-5">
            <input
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
              placeholder="提问关于这个活动的问题..."
              className="flex-1 px-3 py-2 text-[13px] font-sans bg-parchment-100/50 border border-parchment-300 focus:border-accent focus:outline-none transition-colors"
            />
            <button
              onClick={handleAskQuestion}
              disabled={qaLoading || !qaInput.trim()}
              className="px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40 flex items-center gap-1.5"
            >
              {qaLoading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              提问
            </button>
          </div>

          {/* Question list */}
          {qaList.length === 0 ? (
            <p className="text-[13px] font-sans text-ink-400 py-3">暂无问答，成为第一个提问的人</p>
          ) : (
            <div className="space-y-3">
              {qaList.map(q => (
                <div key={q.id} className="border border-parchment-300/40 bg-parchment-100/30">
                  <div className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {q.avatar ? (
                            <img src={q.avatar} className="w-5 h-5 rounded-full object-cover" alt="" />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-parchment-300 flex items-center justify-center text-[10px] text-ink-500">{(q.nickname || '?')[0]}</div>
                          )}
                          <span className="text-[12px] font-sans text-ink-500">{q.nickname || '匿名'}</span>
                          <span className="text-[11px] font-sans text-ink-300">{q.createdAt ? new Date(q.createdAt).toLocaleDateString('zh-CN') : ''}</span>
                        </div>
                        <p className="text-[13px] font-sans text-ink-700 leading-relaxed">{q.content}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(q.userId === user?.id || user?.roles?.includes('ADMIN')) && (
                          <button onClick={() => handleDeleteQa(q.id)} className="text-ink-300 hover:text-red-500 transition-colors">
                            <Trash2 size={13} />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (expandedQ === q.id) { setExpandedQ(null) } else {
                              setExpandedQ(q.id)
                              if (!replies[q.id]) fetchReplies(q.id)
                            }
                          }}
                          className="flex items-center gap-1 text-[11px] font-sans text-ink-400 hover:text-accent transition-colors"
                        >
                          {q.replyCount || 0} 回复
                          {expandedQ === q.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Replies */}
                  <AnimatePresence>
                    {expandedQ === q.id && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-parchment-300/40"
                      >
                        <div className="px-4 py-3 bg-parchment-50/50">
                          {(replies[q.id] || []).length === 0 && (
                            <p className="text-[12px] font-sans text-ink-300 mb-2">暂无回复</p>
                          )}
                          {(replies[q.id] || []).map(r => (
                            <div key={r.id} className="flex items-start gap-2 mb-2.5 last:mb-0">
                              {r.avatar ? (
                                <img src={r.avatar} className="w-4 h-4 rounded-full object-cover mt-0.5" alt="" />
                              ) : (
                                <div className="w-4 h-4 rounded-full bg-parchment-300 flex items-center justify-center text-[9px] text-ink-500 mt-0.5 shrink-0">{(r.nickname || '?')[0]}</div>
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-sans text-ink-500 font-medium">{r.nickname || '匿名'}</span>
                                  <span className="text-[10px] font-sans text-ink-300">{r.createdAt ? new Date(r.createdAt).toLocaleDateString('zh-CN') : ''}</span>
                                  {(r.userId === user?.id || user?.roles?.includes('ADMIN')) && (
                                    <button onClick={() => { handleDeleteQa(r.id); fetchReplies(q.id) }} className="text-ink-300 hover:text-red-500 transition-colors ml-auto">
                                      <Trash2 size={11} />
                                    </button>
                                  )}
                                </div>
                                <p className="text-[12px] font-sans text-ink-600">{r.content}</p>
                              </div>
                            </div>
                          ))}
                          {/* Reply input */}
                          <div className="flex gap-2 mt-3">
                            <input
                              value={replyInputs[q.id] || ''}
                              onChange={(e) => setReplyInputs(prev => ({ ...prev, [q.id]: e.target.value }))}
                              onKeyDown={(e) => e.key === 'Enter' && handleReply(q.id)}
                              placeholder="回复..."
                              className="flex-1 px-2.5 py-1.5 text-[12px] font-sans bg-white border border-parchment-300 focus:border-accent focus:outline-none transition-colors"
                            />
                            <button onClick={() => handleReply(q.id)} disabled={!(replyInputs[q.id] || '').trim()}
                              className="px-3 py-1.5 text-[11px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40">
                              回复
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Combined Summary & Feedback section */}
        <div className="mt-5 bg-parchment-50 border border-parchment-300/50 p-6 lg:p-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Star size={15} className="text-accent" />
              <h3 className="text-[11px] font-sans text-ink-400">活动总结与评价</h3>
            </div>
            {feedbackStats && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Star size={14} className="fill-accent text-accent" />
                  <span className="text-[14px] font-sans text-ink-800 font-medium">{feedbackStats.avgRating || '-'}</span>
                </div>
                <span className="text-[12px] font-sans text-ink-400">({feedbackStats.totalCount} 条评价)</span>
              </div>
            )}
          </div>

          {/* Pinned organizer summary */}
          {summary && (
            <div className="mb-5 p-4 border border-accent/20 bg-accent/[0.03] relative">
              <div className="flex items-center gap-2 mb-2.5">
                <FileText size={14} className="text-accent" />
                <span className="text-[12px] font-sans font-medium text-accent">组织者总结</span>
                <span className="ml-auto text-[11px] font-sans text-ink-300">
                  {summary.createdAt ? new Date(summary.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}
                </span>
              </div>
              <p className="text-[14px] font-sans text-ink-700 leading-relaxed whitespace-pre-wrap">
                {summary.content}
              </p>
              {summary.images && (
                <div className="flex flex-wrap gap-2.5 mt-3">
                  {summary.images.split(',').filter(Boolean).map((url, i) => (
                    <a key={i} href={url} target="_blank" rel="noopener noreferrer"
                      className="block w-24 h-24 border border-parchment-300/50 overflow-hidden hover:shadow-md transition-shadow">
                      <img src={url} alt={`活动图片 ${i + 1}`} className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* User feedback list */}
          {feedbackList.length === 0 && !summary ? (
            <p className="text-[13px] font-sans text-ink-400 py-4">暂无总结与评价</p>
          ) : feedbackList.length === 0 ? (
            <p className="text-[13px] font-sans text-ink-400 py-2">暂无用户评价</p>
          ) : (
            <div className="divide-y divide-parchment-300/40">
              {feedbackList.map((fb, idx) => (
                <div key={fb.id || idx} className="py-3.5">
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map(s => (
                        <Star key={s} size={12}
                          className={s <= fb.rating ? 'fill-accent text-accent' : 'text-parchment-400'}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-sans text-ink-400">
                      {fb.createdAt ? new Date(fb.createdAt).toLocaleDateString('zh-CN') : ''}
                    </span>
                  </div>
                  {fb.comment && (
                    <p className="text-[13px] font-sans text-ink-600 leading-relaxed">{fb.comment}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Registration questions modal */}
      <AnimatePresence>
        {showRegModal && activity?.questions?.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
            onClick={() => setShowRegModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-parchment-50 w-full max-w-[480px] max-h-[80vh] overflow-y-auto p-8 shadow-xl relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button onClick={() => setShowRegModal(false)} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
                <X size={18} />
              </button>
              <h3 className="font-display text-xl text-ink-900 mb-1 flex items-center gap-2">
                <HelpCircle size={18} className="text-accent" /> 报名问题
              </h3>
              <p className="text-[12px] font-sans text-ink-400 mb-5">请回答以下问题以完成报名</p>
              <div className="space-y-4">
                {activity.questions.map((q, i) => (
                  <div key={q.id}>
                    <label className="block text-[13px] font-sans text-ink-700 mb-1">
                      {i + 1}. {q.questionText}
                      {q.required === 1 && <span className="text-red-500 ml-0.5">*</span>}
                    </label>
                    <textarea
                      value={regAnswers[q.id] || ''}
                      onChange={(e) => setRegAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                      rows={2}
                      className="w-full px-0 py-2 bg-transparent border-0 border-b border-ink-300 text-ink-900 text-[14px] font-sans placeholder:text-ink-400 focus:outline-none focus:border-accent transition-colors duration-300 resize-none"
                      placeholder="请输入您的回答..."
                    />
                  </div>
                ))}
              </div>
              <div className="pt-5">
                <button onClick={handleRegister} disabled={regLoading}
                  className="w-full py-2.5 text-[13px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300 disabled:opacity-40 flex items-center justify-center gap-2">
                  {regLoading && <Loader2 size={14} className="animate-spin" />}
                  {regLoading ? '提交中...' : '提交并报名'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feedback modal */}
      <AnimatePresence>
        {showFeedback && (
          <FeedbackModal
            activityId={id}
            onClose={() => setShowFeedback(false)}
            onSubmitted={fetchFeedback}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
