import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Users, CalendarDays, ClipboardCheck, Download, X, MapPin, Clock } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function CheckinManagement() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedActivity, setSelectedActivity] = useState(null)
  const [regs, setRegs] = useState([])
  const [regLoading, setRegLoading] = useState(false)
  const [code, setCode] = useState('')
  const [studentNo, setStudentNo] = useState('')
  const [actionLoading, setActionLoading] = useState(false)
  const [msg, setMsg] = useState({ text: '', type: '' })

  const fetchActivities = useCallback(async () => {
    try {
      const { data: res } = await activityApi.getMyActivities()
      if (res.code === 200) {
        // Only show activities that can have check-ins
        const eligible = (res.data || []).filter(a =>
          ['APPROVED', 'IN_PROGRESS', 'REGISTRATION_CLOSED', 'FINISHED'].includes(a.status)
        )
        setActivities(eligible)
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchActivities() }, [fetchActivities])

  const fetchRegs = async (activityId) => {
    setRegLoading(true)
    try {
      const { data: res } = await activityApi.getRegistrations(activityId)
      if (res.code === 200) setRegs(res.data || [])
    } catch (e) { console.error(e) }
    finally { setRegLoading(false) }
  }

  const selectActivity = (act) => {
    setSelectedActivity(act)
    fetchRegs(act.id)
    setCode('')
    setStudentNo('')
    setMsg({ text: '', type: '' })
  }

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 3000)
  }

  const handleCodeCheckin = async (e) => {
    e.preventDefault()
    if (!code || !selectedActivity) return
    setActionLoading(true)
    try {
      const { data: res } = await activityApi.checkinByCode(selectedActivity.id, code)
      if (res.code === 200) { showMsg('签到成功！'); setCode(''); fetchRegs(selectedActivity.id) }
      else showMsg(res.message, 'error')
    } catch (err) { showMsg(err.response?.data?.message || '签到失败', 'error') }
    finally { setActionLoading(false) }
  }

  const handleStudentCheckin = async (e) => {
    e.preventDefault()
    if (!studentNo || !selectedActivity) return
    setActionLoading(true)
    try {
      const { data: res } = await activityApi.checkinByStudentNo(selectedActivity.id, studentNo)
      if (res.code === 200) { showMsg('签到成功！'); setStudentNo(''); fetchRegs(selectedActivity.id) }
      else showMsg(res.message, 'error')
    } catch (err) { showMsg(err.response?.data?.message || '签到失败', 'error') }
    finally { setActionLoading(false) }
  }

  const handleExport = async () => {
    if (!selectedActivity) return
    try {
      const res = await activityApi.exportRegistrations(selectedActivity.id)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `registrations_${selectedActivity.id}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (e) { showMsg('导出失败', 'error') }
  }

  const checkedCount = regs.filter(r => r.checkedIn).length
  const registeredCount = regs.filter(r => r.status === 'REGISTERED').length

  return (
    <DashboardLayout>
      <div className="max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">签到管理</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">管理活动签到，支持验证码签到和学号补签</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : activities.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <ClipboardCheck size={32} className="mx-auto text-ink-300 mb-3" />
            <p className="text-[14px] font-sans text-ink-400">暂无可签到的活动</p>
            <p className="text-[12px] font-sans text-ink-400 mt-1">活动审核通过后才可进行签到管理</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Activity list */}
            <div className="lg:col-span-1">
              <h3 className="text-[11px] font-sans text-ink-400 mb-3 tracking-widest uppercase">选择活动</h3>
              <div className="space-y-1.5">
                {activities.map(act => (
                  <button key={act.id} onClick={() => selectActivity(act)}
                    className={`w-full text-left px-3 py-2.5 transition-all duration-200 border ${
                      selectedActivity?.id === act.id
                        ? 'border-bronze/40 bg-bronze/5'
                        : 'border-parchment-300/40 bg-parchment-50 hover:border-parchment-400'
                    }`}
                  >
                    <p className="text-[13px] font-sans text-ink-800 font-medium truncate">{act.title}</p>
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

            {/* Checkin panel */}
            <div className="lg:col-span-2">
              {!selectedActivity ? (
                <div className="py-20 text-center">
                  <p className="text-[13px] font-sans text-ink-400">← 选择一个活动进行签到管理</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Activity info */}
                  <div className="bg-parchment-50 border border-parchment-300/50 p-5">
                    <h3 className="text-[15px] font-sans text-ink-800 font-medium">{selectedActivity.title}</h3>
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-[12px] font-sans text-ink-400">
                      <span className="flex items-center gap-1"><Clock size={12} />{formatDate(selectedActivity.startTime)} - {formatDate(selectedActivity.endTime)}</span>
                      <span className="flex items-center gap-1"><MapPin size={12} />{selectedActivity.location || '-'}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-3">
                      <span className="px-2.5 py-1 text-[12px] font-sans text-green-700 bg-green-50 border border-green-200">
                        已签到 {checkedCount}/{registeredCount}
                      </span>
                      <button onClick={handleExport}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-sans border border-parchment-300 text-ink-500 hover:text-bronze hover:border-bronze transition-all duration-300"
                      >
                        <Download size={12} /> 导出CSV
                      </button>
                    </div>
                  </div>

                  {/* Message */}
                  <AnimatePresence>
                    {msg.text && (
                      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className={`px-4 py-2.5 text-[13px] font-sans ${msg.type === 'error' ? 'text-red-600 bg-red-50/60' : 'text-green-700 bg-green-50/60'}`}
                      >
                        {msg.text}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Checkin forms */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-parchment-50 border border-parchment-300/50 p-4">
                      <h4 className="text-[11px] font-sans text-ink-400 mb-3">验证码签到</h4>
                      <form onSubmit={handleCodeCheckin} className="flex gap-2">
                        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="输入签到码"
                          className="flex-1 auth-input !py-2" />
                        <button type="submit" disabled={actionLoading}
                          className="px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40"
                        >{actionLoading ? <Loader2 size={14} className="animate-spin" /> : '确认'}</button>
                      </form>
                    </div>

                    <div className="bg-parchment-50 border border-parchment-300/50 p-4">
                      <h4 className="text-[11px] font-sans text-ink-400 mb-3">学号补签</h4>
                      <form onSubmit={handleStudentCheckin} className="flex gap-2">
                        <input value={studentNo} onChange={(e) => setStudentNo(e.target.value)} placeholder="输入学号"
                          className="flex-1 auth-input !py-2" />
                        <button type="submit" disabled={actionLoading}
                          className="px-4 py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40"
                        >{actionLoading ? <Loader2 size={14} className="animate-spin" /> : '确认'}</button>
                      </form>
                    </div>
                  </div>

                  {/* Registration list */}
                  <div className="bg-parchment-50 border border-parchment-300/50">
                    <div className="px-4 py-3 border-b border-parchment-300/40">
                      <h4 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase">报名列表</h4>
                    </div>
                    {regLoading ? (
                      <div className="flex justify-center py-10"><Loader2 size={18} className="animate-spin text-bronze" /></div>
                    ) : regs.length === 0 ? (
                      <p className="text-[13px] font-sans text-ink-400 py-8 text-center">暂无报名</p>
                    ) : (
                      <div className="divide-y divide-parchment-300/40">
                        <div className="grid grid-cols-12 gap-2 px-4 py-2.5 bg-parchment-100/50 text-[11px] font-sans text-ink-400 tracking-wider">
                          <span className="col-span-3">姓名</span>
                          <span className="col-span-3">学号</span>
                          <span className="col-span-3">班级</span>
                          <span className="col-span-3 text-right">签到状态</span>
                        </div>
                        {regs.filter(r => r.status === 'REGISTERED').map(r => (
                          <div key={r.id} className="grid grid-cols-12 gap-2 px-4 py-3 items-center text-[13px] font-sans hover:bg-parchment-100/30 transition-colors">
                            <span className="col-span-3 text-ink-800 truncate">{r.realName || r.username || '-'}</span>
                            <span className="col-span-3 text-ink-600">{r.studentNo || '-'}</span>
                            <span className="col-span-3 text-ink-600 truncate">{r.className || '-'}</span>
                            <span className={`col-span-3 text-right text-[12px] ${r.checkedIn ? 'text-green-700' : 'text-ink-400'}`}>
                              {r.checkedIn ? '✓ 已签到' : '未签到'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
