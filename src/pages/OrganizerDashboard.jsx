import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Loader2, CalendarDays, Users, UserCheck, ClipboardCheck, Star, Clock, MapPin, BarChart3 } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { statsApi } from '../api/stats'

const STATUS_LABEL = {
  DRAFT: '草稿', PENDING_AUDIT: '待审核', APPROVED: '报名中', REJECTED: '已驳回',
  REGISTRATION_CLOSED: '报名截止', IN_PROGRESS: '进行中', FINISHED: '已结束', CANCELLED: '已取消',
}

const STATUS_COLOR = {
  DRAFT: 'text-ink-500 bg-parchment-200',
  PENDING_AUDIT: 'text-yellow-600 bg-yellow-50',
  APPROVED: 'text-green-700 bg-green-50',
  REJECTED: 'text-red-600 bg-red-50',
  REGISTRATION_CLOSED: 'text-orange-600 bg-orange-50',
  IN_PROGRESS: 'text-blue-600 bg-blue-50',
  FINISHED: 'text-ink-500 bg-parchment-200',
  CANCELLED: 'text-ink-400 bg-parchment-100',
}

function StatCard({ icon: Icon, label, value, delay = 0, accent = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: delay * 0.08 }}
      className={`bg-parchment-50 border p-5 ${accent ? 'border-bronze/30' : 'border-parchment-300/50'}`}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-9 h-9 flex items-center justify-center ${accent ? 'bg-bronze/8' : 'bg-parchment-100'}`}>
          <Icon size={18} strokeWidth={1.5} className={accent ? 'text-bronze' : 'text-ink-500'} />
        </div>
        <span className="text-[11px] font-sans text-ink-400">{label}</span>
      </div>
      <p className="font-display text-[1.75rem] font-medium text-ink-900 leading-none">
        {value ?? '-'}
      </p>
    </motion.div>
  )
}

function BarItem({ label, value, max, delay = 0 }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: delay * 0.06 }}
      className="flex items-center gap-3"
    >
      <span className="w-20 flex-shrink-0 text-[12px] font-sans text-ink-500 text-right truncate">{label}</span>
      <div className="flex-1 h-6 bg-parchment-200/60 relative overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, delay: delay * 0.06 + 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="h-full bg-bronze/20"
        />
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-sans text-ink-600 font-medium">
          {value}
        </span>
      </div>
    </motion.div>
  )
}

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function OrganizerDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data: res } = await statsApi.organizerDashboard()
        if (res.code === 200) setStats(res.data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 size={24} className="animate-spin text-bronze" />
        </div>
      </DashboardLayout>
    )
  }

  if (!stats) {
    return (
      <DashboardLayout>
        <div className="py-20 text-center">
          <p className="text-[14px] font-sans text-ink-400">无法加载统计数据</p>
        </div>
      </DashboardLayout>
    )
  }

  const activityList = stats.activityList || []
  const checkinRate = stats.totalRegistrations > 0
    ? Math.round((stats.totalCheckins / stats.totalRegistrations) * 100) : 0

  return (
    <DashboardLayout>
      <div className="max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">数据看板</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">您创建的活动运营数据概览</p>
        </div>

        {/* Overview cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <StatCard icon={CalendarDays} label="活动总数" value={stats.totalActivities} delay={1} accent />
          <StatCard icon={Users} label="报名总人数" value={stats.totalRegistrations} delay={2} />
          <StatCard icon={ClipboardCheck} label="签到总人数" value={stats.totalCheckins} delay={3} />
          <StatCard icon={Star} label="平均评分" value={stats.avgRating ? Number(stats.avgRating).toFixed(1) : '-'} delay={4} accent />
          <StatCard icon={UserCheck} label="待审核报名" value={stats.pendingReviewCount} delay={5} />
          <StatCard icon={BarChart3} label="签到率" value={`${checkinRate}%`} delay={6} />
        </div>

        {/* Charts area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Status breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-5 tracking-widest uppercase">活动状态分布</h3>
            {stats.statusStats && stats.statusStats.length > 0 ? (
              <div className="space-y-2.5">
                {stats.statusStats.map((s, idx) => {
                  const maxVal = Math.max(...stats.statusStats.map(x => x.count || 0), 1)
                  return (
                    <BarItem
                      key={s.status || idx}
                      label={STATUS_LABEL[s.status] || s.status || '未知'}
                      value={s.count || 0}
                      max={maxVal}
                      delay={idx}
                    />
                  )
                })}
              </div>
            ) : (
              <p className="text-[13px] font-sans text-ink-400 py-4">暂无数据</p>
            )}
          </motion.div>

          {/* Quick summary */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-5 tracking-widest uppercase">数据概要</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-parchment-300/30">
                <span className="text-[13px] font-sans text-ink-500">总参与人次</span>
                <span className="font-display text-lg text-ink-900 font-medium">{stats.totalParticipants || 0}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-parchment-300/30">
                <span className="text-[13px] font-sans text-ink-500">通过审核报名</span>
                <span className="font-display text-lg text-ink-900 font-medium">{stats.totalRegistrations || 0}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-parchment-300/30">
                <span className="text-[13px] font-sans text-ink-500">完成签到</span>
                <span className="font-display text-lg text-ink-900 font-medium">{stats.totalCheckins || 0}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-parchment-300/30">
                <span className="text-[13px] font-sans text-ink-500">签到完成率</span>
                <span className="font-display text-lg text-ink-900 font-medium">{checkinRate}%</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-[13px] font-sans text-ink-500">活动平均评分</span>
                <span className="font-display text-lg text-ink-900 font-medium">{stats.avgRating ? Number(stats.avgRating).toFixed(1) : '-'} <span className="text-[11px] text-ink-400 font-sans">/ 5</span></span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Per-activity detail table */}
        {activityList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="bg-parchment-50 border border-parchment-300/50"
          >
            <div className="px-6 py-4 border-b border-parchment-300/40">
              <h3 className="text-[11px] font-sans text-ink-400 tracking-widest uppercase">各活动明细</h3>
            </div>

            {/* Table header */}
            <div className="hidden sm:grid grid-cols-12 gap-2 px-6 py-2.5 bg-parchment-100/50 text-[11px] font-sans text-ink-400 tracking-wider border-b border-parchment-300/30">
              <span className="col-span-3">活动名称</span>
              <span className="col-span-1 text-center">状态</span>
              <span className="col-span-1 text-center">报名</span>
              <span className="col-span-1 text-center">待审核</span>
              <span className="col-span-1 text-center">签到</span>
              <span className="col-span-1 text-center">签到率</span>
              <span className="col-span-1 text-center">评分</span>
              <span className="col-span-1 text-center">评价数</span>
              <span className="col-span-2">时间 / 地点</span>
            </div>

            <div className="divide-y divide-parchment-300/30">
              {activityList.map((act, idx) => {
                const regCount = act.regCount ?? act.reg_count ?? 0
                const pendingCount = act.pendingCount ?? act.pending_count ?? 0
                const checkinCount = act.checkinCount ?? act.checkin_count ?? 0
                const actCheckinRate = regCount > 0 ? Math.round((checkinCount / regCount) * 100) : 0
                const ratingVal = act.avgRating ?? act.avg_rating
                const avgRating = ratingVal != null && ratingVal > 0 ? Number(ratingVal).toFixed(1) : '-'
                const feedbackCount = act.feedbackCount ?? act.feedback_count ?? 0
                const startTime = act.startTime ?? act.start_time
                const actStatus = act.activityStatus ?? act.activity_status ?? act.status

                return (
                  <motion.div
                    key={act.id || idx}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: idx * 0.03 }}
                    className="px-6 py-3 hover:bg-parchment-100/30 transition-colors"
                  >
                    {/* Desktop */}
                    <div className="hidden sm:grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-3 min-w-0">
                        <p className="text-[13px] font-sans text-ink-800 font-medium truncate">{act.title}</p>
                      </div>
                      <div className="col-span-1 text-center">
                        <span className={`inline-block px-1.5 py-0.5 text-[10px] font-sans ${STATUS_COLOR[actStatus] || 'text-ink-500 bg-parchment-200'}`}>
                          {STATUS_LABEL[actStatus] || actStatus || '-'}
                        </span>
                      </div>
                      <span className="col-span-1 text-center text-[13px] font-sans text-ink-700">{regCount}</span>
                      <span className={`col-span-1 text-center text-[13px] font-sans ${pendingCount > 0 ? 'text-orange-600 font-medium' : 'text-ink-400'}`}>
                        {pendingCount}
                      </span>
                      <span className="col-span-1 text-center text-[13px] font-sans text-ink-700">{checkinCount}</span>
                      <span className={`col-span-1 text-center text-[13px] font-sans ${actCheckinRate >= 80 ? 'text-green-700' : actCheckinRate >= 50 ? 'text-ink-700' : 'text-ink-400'}`}>
                        {regCount > 0 ? `${actCheckinRate}%` : '-'}
                      </span>
                      <span className="col-span-1 text-center text-[13px] font-sans text-ink-700">
                        {avgRating !== '-' ? avgRating : '-'}
                      </span>
                      <span className="col-span-1 text-center text-[13px] font-sans text-ink-400">
                        {feedbackCount}
                      </span>
                      <div className="col-span-2 min-w-0 text-[11px] font-sans text-ink-400">
                        <div className="flex items-center gap-1 truncate"><Clock size={10} />{formatDate(startTime)}</div>
                        <div className="flex items-center gap-1 truncate mt-0.5"><MapPin size={10} />{act.location || '-'}</div>
                      </div>
                    </div>

                    {/* Mobile */}
                    <div className="sm:hidden space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[13px] font-sans text-ink-800 font-medium truncate flex-1">{act.title}</p>
                        <span className={`ml-2 px-1.5 py-0.5 text-[10px] font-sans ${STATUS_COLOR[actStatus] || 'text-ink-500 bg-parchment-200'}`}>
                          {STATUS_LABEL[actStatus] || actStatus || '-'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-3 text-[12px] font-sans text-ink-500">
                        <span>报名 {regCount}</span>
                        <span>签到 {checkinCount}</span>
                        <span>签到率 {regCount > 0 ? `${actCheckinRate}%` : '-'}</span>
                        <span>评分 {avgRating}</span>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  )
}
