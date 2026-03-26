import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, X, ChevronDown, Download, Eye, Users, CalendarDays, CheckCircle, XCircle } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'
import { notificationApi } from '../api/notification'

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function DetailModal({ registration, questions, onClose }) {
  if (!registration) return null
  const r = registration
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        className="bg-parchment-50 w-full max-w-[500px] max-h-[80vh] overflow-y-auto p-8 shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
          <X size={18} />
        </button>
        <h3 className="font-display text-xl text-ink-900 mb-1">报名详情</h3>
        <div className="w-8 h-px bg-bronze/40 mb-5" />

        <div className="space-y-3 text-[13px] font-sans">
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">用户名</span>
            <span className="text-ink-800">{r.username || '-'}</span>
          </div>
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">姓名</span>
            <span className="text-ink-800">{r.realName || '-'}</span>
          </div>
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">学号</span>
            <span className="text-ink-800">{r.studentNo || '-'}</span>
          </div>
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">班级</span>
            <span className="text-ink-800">{r.className || '-'}</span>
          </div>
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">入学年份</span>
            <span className="text-ink-800">{r.enrollmentYear || '-'}</span>
          </div>
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">报名时间</span>
            <span className="text-ink-800">{formatDate(r.registeredAt)}</span>
          </div>
          <div className="flex justify-between border-b border-parchment-300/40 pb-2">
            <span className="text-ink-400">签到状态</span>
            <span className={r.checkedIn ? 'text-green-700' : 'text-ink-400'}>
              {r.checkedIn ? `已签到 (${r.checkinType === 'CODE' ? '签到码' : '学号补签'}) ${formatDate(r.checkinTime)}` : '未签到'}
            </span>
          </div>
        </div>

        {/* Answers */}
        {r.answers && r.answers.length > 0 && (
          <div className="mt-6">
            <h4 className="text-[11px] font-sans text-ink-400 mb-3">问题回答</h4>
            <div className="space-y-3">
              {r.answers.map((a, i) => {
                const q = questions?.find(qq => qq.id === a.questionId)
                return (
                  <div key={a.id || i} className="bg-parchment-100/50 p-3">
                    <p className="text-[12px] font-sans text-ink-500 mb-1">Q{i + 1}: {q?.questionText || `问题 #${a.questionId}`}</p>
                    <p className="text-[13px] font-sans text-ink-800">{a.answerText || '（未回答）'}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

export default function RegistrationReview() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedActivity, setSelectedActivity] = useState(null)
  const [registrations, setRegistrations] = useState([])
  const [regLoading, setRegLoading] = useState(false)
  const [viewReg, setViewReg] = useState(null)
  const [msg, setMsg] = useState({ text: '', type: '' })
  const [actionLoading, setActionLoading] = useState('')
  const [statusFilter, setStatusFilter] = useState('PENDING_REVIEW')
  const [pendingMap, setPendingMap] = useState({})

  const buildPendingMap = (pendingByActivity) => {
    const map = {}
    if (Array.isArray(pendingByActivity)) {
      pendingByActivity.forEach(item => {
        const actId = String(item.activityId ?? item.activity_id ?? '')
        const count = Number(item.pendingCount ?? item.pending_count ?? 0)
        if (actId && count > 0) map[actId] = count
      })
    }
    return map
  }

  const fetchPendingMap = useCallback(async () => {
    try {
      const { data: bRes } = await notificationApi.badges()
      if (bRes?.code === 200) {
        setPendingMap(buildPendingMap(bRes.data?.pendingByActivity))
      }
    } catch (e) { /* ignore */ }
  }, [])

  const fetchActivities = useCallback(async () => {
    try {
      const { data: res } = await activityApi.getMyActivities()
      if (res.code === 200) setActivities(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    fetchActivities()
    fetchPendingMap()
  }, [fetchActivities, fetchPendingMap])

  const fetchRegistrations = async (actId) => {
    setRegLoading(true)
    try {
      const { data: res } = await activityApi.getRegistrations(actId)
      if (res.code === 200) setRegistrations(res.data || [])
      else setRegistrations([])
    } catch (e) { setRegistrations([]) }
    finally { setRegLoading(false) }
  }

  const selectActivity = (act) => {
    setSelectedActivity(act)
    setStatusFilter('PENDING_REVIEW')
    fetchRegistrations(act.id)
  }

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const refreshBadgeDot = async () => {
    try {
      const { data: bRes } = await notificationApi.badges()
      if (bRes?.code === 200) {
        const hasPending = bRes.data?.pendingRegistrations || false
        window.dispatchEvent(new CustomEvent('badge:update', {
          detail: { type: 'dot', path: '/dashboard/registration-review', show: hasPending }
        }))
        setPendingMap(buildPendingMap(bRes.data?.pendingByActivity))
      }
    } catch (e) { /* ignore */ }
  }

  const handleApprove = async (regId) => {
    setActionLoading(`approve-${regId}`)
    try {
      const { data: res } = await activityApi.approveRegistration(regId)
      if (res.code === 200) {
        showMsg('已通过该报名')
        await fetchRegistrations(selectedActivity.id)
        refreshBadgeDot()
      } else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const handleReject = async (regId) => {
    setActionLoading(`reject-${regId}`)
    try {
      const { data: res } = await activityApi.rejectRegistration(regId)
      if (res.code === 200) {
        showMsg('已拒绝该报名')
        await fetchRegistrations(selectedActivity.id)
        refreshBadgeDot()
      } else showMsg(res.message, 'error')
    } catch (e) { showMsg(e.response?.data?.message || '操作失败', 'error') }
    finally { setActionLoading('') }
  }

  const exportList = (type) => {
    let list = registrations
    let filename = '报名名单'

    if (type === 'approved') {
      list = registrations.filter(r => r.status === 'REGISTERED')
      filename = '已通过名单'
    } else if (type === 'checkedin') {
      list = registrations.filter(r => r.checkedIn)
      filename = '已签到名单'
    }

    if (list.length === 0) {
      showMsg('没有可导出的数据', 'error')
      return
    }

    let csv = '\uFEFF'
    if (type === 'checkedin') {
      csv += '姓名,学号,班级,入学年份,签到方式,签到时间\n'
      list.forEach(r => {
        csv += `${r.realName || r.username || ''},${r.studentNo || ''},${r.className || ''},${r.enrollmentYear || ''},${r.checkinType === 'CODE' ? '签到码' : '学号补签'},${r.checkinTime ? new Date(r.checkinTime).toLocaleString('zh-CN') : ''}\n`
      })
    } else if (type === 'approved') {
      csv += '姓名,学号,班级,入学年份,签到码,报名时间\n'
      list.forEach(r => {
        csv += `${r.realName || r.username || ''},${r.studentNo || ''},${r.className || ''},${r.enrollmentYear || ''},${r.checkinCode || ''},${r.registeredAt ? new Date(r.registeredAt).toLocaleString('zh-CN') : ''}\n`
      })
    } else {
      csv += '姓名,学号,班级,入学年份,状态,报名时间\n'
      list.forEach(r => {
        csv += `${r.realName || r.username || ''},${r.studentNo || ''},${r.className || ''},${r.enrollmentYear || ''},${r.status || ''},${r.registeredAt ? new Date(r.registeredAt).toLocaleString('zh-CN') : ''}\n`
      })
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${selectedActivity?.title || '活动'}_${filename}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
    showMsg('导出成功')
  }

  // Activities that have questions (need review)
  const activitiesWithQuestions = activities.filter(a => a.questions && a.questions.length > 0)
  const activitiesWithoutQuestions = activities.filter(a => !a.questions || a.questions.length === 0)

  return (
    <DashboardLayout>
      <div className="max-w-6xl">
        <div className="mb-8">
          <h2 className="font-display text-2xl text-ink-900 mb-1">报名审核</h2>
          <div className="w-10 h-px bg-bronze/40 mb-2" />
          <p className="text-[13px] font-sans text-ink-400">审核报名申请，通过或拒绝报名，管理报名名单</p>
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
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Activity list */}
            <div className="lg:col-span-1">
              <h3 className="text-[11px] font-sans text-ink-400 mb-3 tracking-widest uppercase">我的活动</h3>
              <div className="space-y-1.5">
                {activities.length === 0 && (
                  <p className="text-[13px] font-sans text-ink-400 py-6 text-center">暂无活动</p>
                )}
                {activitiesWithQuestions.length > 0 && (
                  <p className="text-[10px] font-sans text-amber-600 mb-1 tracking-wider">● 有筛选问题</p>
                )}
                {activitiesWithQuestions.map(act => (
                  <button key={act.id} onClick={() => selectActivity(act)}
                    className={`w-full text-left px-3 py-2.5 transition-all duration-200 border ${
                      selectedActivity?.id === act.id
                        ? 'border-bronze/40 bg-bronze/5'
                        : pendingMap[String(act.id)] ? 'border-orange-300/60 bg-orange-50/30 hover:border-orange-400' : 'border-parchment-300/40 bg-parchment-50 hover:border-parchment-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-sans text-ink-800 font-medium truncate flex-1">{act.title}</p>
                      {pendingMap[String(act.id)] > 0 && (
                        <span className="ml-2 w-[8px] h-[8px] bg-red-500 rounded-full flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[11px] font-sans text-ink-400 flex items-center gap-1">
                        <Users size={11} /> {act.currentParticipants || 0}{act.maxParticipants > 0 ? `/${act.maxParticipants}` : ''}
                      </span>
                      <span className="text-[11px] font-sans text-ink-400 flex items-center gap-1">
                        <CalendarDays size={11} /> {formatDate(act.startTime)}
                      </span>
                    </div>
                  </button>
                ))}
                {activitiesWithoutQuestions.length > 0 && activitiesWithQuestions.length > 0 && (
                  <div className="h-px bg-parchment-300/40 my-2" />
                )}
                {activitiesWithoutQuestions.length > 0 && (
                  <p className="text-[10px] font-sans text-ink-400 mb-1 tracking-wider">○ 无筛选问题</p>
                )}
                {activitiesWithoutQuestions.map(act => (
                  <button key={act.id} onClick={() => selectActivity(act)}
                    className={`w-full text-left px-3 py-2.5 transition-all duration-200 border ${
                      selectedActivity?.id === act.id
                        ? 'border-bronze/40 bg-bronze/5'
                        : pendingMap[String(act.id)] ? 'border-orange-300/60 bg-orange-50/30 hover:border-orange-400' : 'border-parchment-300/40 bg-parchment-50 hover:border-parchment-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-sans text-ink-800 font-medium truncate flex-1">{act.title}</p>
                      {pendingMap[String(act.id)] > 0 && (
                        <span className="ml-2 w-[8px] h-[8px] bg-red-500 rounded-full flex-shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[11px] font-sans text-ink-400 flex items-center gap-1">
                        <Users size={11} /> {act.currentParticipants || 0}{act.maxParticipants > 0 ? `/${act.maxParticipants}` : ''}
                      </span>
                      <span className="text-[11px] font-sans text-ink-400 flex items-center gap-1">
                        <CalendarDays size={11} /> {formatDate(act.startTime)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Registration list */}
            <div className="lg:col-span-2">
              {!selectedActivity ? (
                <div className="py-20 text-center">
                  <p className="text-[13px] font-sans text-ink-400">← 选择一个活动查看报名情况</p>
                </div>
              ) : regLoading ? (
                <div className="flex justify-center py-20">
                  <Loader2 size={20} className="animate-spin text-bronze" />
                </div>
              ) : (
                <div>
                  {/* Header with stats */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-[15px] font-sans text-ink-800 font-medium">{selectedActivity.title}</h3>
                        <p className="text-[12px] font-sans text-ink-400 mt-0.5">
                          共 {registrations.length} 人报名
                          {registrations.filter(r => r.status === 'PENDING_REVIEW').length > 0 && (
                            <span className="text-orange-600 ml-2">· {registrations.filter(r => r.status === 'PENDING_REVIEW').length} 人待审核</span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => exportList('all')}
                          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-bronze hover:border-bronze transition-all duration-300">
                          <Download size={12} /> 全部
                        </button>
                        <button onClick={() => exportList('approved')}
                          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-bronze hover:border-bronze transition-all duration-300">
                          <Download size={12} /> 已通过
                        </button>
                        <button onClick={() => exportList('checkedin')}
                          className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-bronze hover:border-bronze transition-all duration-300">
                          <Download size={12} /> 已签到
                        </button>
                      </div>
                    </div>

                    {/* Status filter tabs */}
                    <div className="flex items-center gap-1 mt-4 border-b border-parchment-300/40">
                      {[
                        { key: 'PENDING_REVIEW', label: '待审核', color: 'text-orange-600' },
                        { key: 'REGISTERED', label: '已通过', color: 'text-green-700' },
                        { key: 'REJECTED', label: '已拒绝', color: 'text-red-600' },
                        { key: 'ALL', label: '全部', color: 'text-ink-600' },
                      ].map(tab => {
                        const count = tab.key === 'ALL' ? registrations.length : registrations.filter(r => r.status === tab.key).length
                        return (
                          <button key={tab.key} onClick={() => setStatusFilter(tab.key)}
                            className={`px-3 py-2 text-[12px] font-sans transition-all duration-200 border-b-2 -mb-px ${
                              statusFilter === tab.key
                                ? `${tab.color} border-current font-medium`
                                : 'text-ink-400 border-transparent hover:text-ink-600'
                            }`}
                          >
                            {tab.label} ({count})
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {(() => {
                    const filtered = statusFilter === 'ALL' ? registrations : registrations.filter(r => r.status === statusFilter)
                    return filtered.length === 0 ? (
                      <p className="text-[13px] font-sans text-ink-400 py-10 text-center">
                        {registrations.length === 0 ? '暂无报名记录' : `没有${statusFilter === 'PENDING_REVIEW' ? '待审核' : statusFilter === 'REGISTERED' ? '已通过' : statusFilter === 'REJECTED' ? '已拒绝' : ''}的报名`}
                      </p>
                    ) : (
                    <div className="border border-parchment-300/50 bg-parchment-50 divide-y divide-parchment-300/30">
                      {/* Header */}
                      <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-parchment-100/50 text-[11px] font-sans text-ink-400 tracking-wider">
                        <span className="col-span-2">姓名</span>
                        <span className="col-span-2">学号</span>
                        <span className="col-span-2">状态</span>
                        <span className="col-span-2">报名时间</span>
                        <span className="col-span-4 text-right">操作</span>
                      </div>
                      {filtered.map(r => (
                        <div key={r.id} className={`grid grid-cols-12 gap-2 px-4 py-3 items-center text-[13px] font-sans transition-colors ${
                          r.status === 'PENDING_REVIEW' ? 'bg-orange-50/40 hover:bg-orange-50/60 border-l-2 border-l-orange-400' : 'hover:bg-parchment-100/30'
                        }`}>
                          <span className="col-span-2 text-ink-800 truncate">{r.realName || r.username || '-'}</span>
                          <span className="col-span-2 text-ink-600">{r.studentNo || '-'}</span>
                          <span className={`col-span-2 text-[12px] ${
                            r.status === 'PENDING_REVIEW' ? 'text-yellow-600' :
                            r.status === 'REGISTERED' ? 'text-green-700' :
                            r.status === 'REJECTED' ? 'text-red-600' : 'text-ink-400'
                          }`}>
                            {r.status === 'PENDING_REVIEW' ? '待审核' :
                             r.status === 'REGISTERED' ? (r.checkedIn ? '已签到' : '已通过') :
                             r.status === 'REJECTED' ? '已拒绝' : r.status}
                          </span>
                          <span className="col-span-2 text-ink-500 text-[12px]">{formatDate(r.registeredAt)}</span>
                          <div className="col-span-4 flex items-center justify-end gap-1.5">
                            {r.status === 'PENDING_REVIEW' && (
                              <>
                                <button onClick={() => handleApprove(r.id)}
                                  disabled={actionLoading === `approve-${r.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans border border-green-200 text-green-700 hover:bg-green-50 transition-all duration-300 disabled:opacity-40">
                                  {actionLoading === `approve-${r.id}` ? <Loader2 size={11} className="animate-spin" /> : <CheckCircle size={11} />} 通过
                                </button>
                                <button onClick={() => handleReject(r.id)}
                                  disabled={actionLoading === `reject-${r.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans border border-red-200 text-red-600 hover:bg-red-50 transition-all duration-300 disabled:opacity-40">
                                  {actionLoading === `reject-${r.id}` ? <Loader2 size={11} className="animate-spin" /> : <XCircle size={11} />} 拒绝
                                </button>
                              </>
                            )}
                            <button onClick={() => setViewReg(r)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-bronze hover:border-bronze transition-all duration-300">
                              <Eye size={11} /> 详情
                            </button>
                          </div>
                        </div>
                      ))}
                    
                    </div>
                    )
                  })()}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Detail modal */}
      <AnimatePresence>
        {viewReg && (
          <DetailModal
            registration={viewReg}
            questions={selectedActivity?.questions}
            onClose={() => setViewReg(null)}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
