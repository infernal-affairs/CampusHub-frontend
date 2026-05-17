import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Users, CalendarDays, ShieldCheck, ClipboardList, FileText, ArrowRight, Megaphone, TrendingUp, UserCheck } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { statsApi } from '../api/stats'
import { activityApi } from '../api/activity'
import { announcementApi } from '../api/announcement'

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
})

function KpiCard({ icon: Icon, value, label, color, delay, onClick }) {
  return (
    <motion.div
      {...fade(delay)}
      onClick={onClick}
      className={`bg-parchment-50/80 backdrop-blur-sm border border-parchment-300/40 p-5 rounded-xl
        ${onClick ? 'cursor-pointer hover:shadow-md hover:border-[#607B8A]/30 transition-all duration-300' : ''}`}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}12` }}>
          <Icon size={20} style={{ color }} />
        </div>
      </div>
      <p className="font-display text-[2rem] font-semibold text-ink-900 leading-none mb-1">
        {value ?? '-'}
      </p>
      <p className="text-[12px] font-sans text-ink-400 tracking-wide">{label}</p>
    </motion.div>
  )
}

function SectionCard({ title, icon: Icon, delay, onClick, children }) {
  return (
    <motion.div
      {...fade(delay)}
      className="bg-parchment-50/80 backdrop-blur-sm border border-parchment-300/40 rounded-xl p-6"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#607B8A]/8">
            <Icon size={16} className="text-[#607B8A]" />
          </div>
          <span className="text-[13px] font-sans font-medium text-ink-700">{title}</span>
        </div>
        {onClick && (
          <button onClick={onClick} className="text-ink-300 hover:text-[#607B8A] transition-colors">
            <ArrowRight size={14} />
          </button>
        )}
      </div>
      {children}
    </motion.div>
  )
}

function formatTime(str) {
  if (!str) return ''
  return new Date(str).toLocaleString('zh-CN', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

export default function AdminHome() {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [pendingList, setPendingList] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        const [sRes, pRes] = await Promise.all([
          statsApi.adminDashboard(),
          activityApi.listPending(),
        ])
        if (sRes.data?.code === 200) setStats(sRes.data.data)
        if (pRes.data?.code === 200) {
          const list = Array.isArray(pRes.data.data) ? pRes.data.data : (pRes.data.data?.records || [])
          setPendingList(list.slice(0, 5))
        }
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    })()
  }, [])

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 size={24} className="animate-spin text-[#607B8A]" />
        </div>
      </DashboardLayout>
    )
  }

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 6) return '夜深了'
    if (h < 9) return '早上好'
    if (h < 12) return '上午好'
    if (h < 14) return '中午好'
    if (h < 18) return '下午好'
    return '晚上好'
  })()

  return (
    <DashboardLayout>
      <div>
        {/* Header */}
        <motion.div {...fade(0)} className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">
            {greeting}，管理员
          </h2>
          <p className="mt-2 text-[13px] font-sans text-ink-400">
            {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
            {' · '}系统运行正常
          </p>
        </motion.div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <KpiCard
            icon={ShieldCheck}
            value={stats?.pendingAuditCount || 0}
            label="待审核活动"
            color="#e67e22"
            delay={0.05}
            onClick={() => navigate('/dashboard/audit')}
          />
          <KpiCard
            icon={CalendarDays}
            value={stats?.totalActivities || 0}
            label="活动总数"
            color="#607B8A"
            delay={0.1}
            onClick={() => navigate('/dashboard/admin-activities')}
          />
          <KpiCard
            icon={Users}
            value={stats?.totalUsers || 0}
            label="用户总数"
            color="#3b82f6"
            delay={0.15}
            onClick={() => navigate('/dashboard/users')}
          />
          <KpiCard
            icon={TrendingUp}
            value={stats?.totalRegistrations || 0}
            label="累计报名"
            color="#10b981"
            delay={0.2}
            onClick={() => navigate('/dashboard/stats')}
          />
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
          {/* Pending Audit */}
          <SectionCard title="待审核活动" icon={ShieldCheck} delay={0.25}
            onClick={() => navigate('/dashboard/audit')}>
            {pendingList.length > 0 ? (
              <div className="space-y-3">
                {pendingList.map((a, i) => (
                  <div
                    key={a.id || i}
                    className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-parchment-100/60 transition-colors cursor-pointer"
                    onClick={() => navigate('/dashboard/audit')}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-sans text-ink-800 truncate">{a.title}</p>
                      <p className="text-[11px] font-sans text-ink-400">
                        {a.organizerName || a.creatorName || '组织者'} · {formatTime(a.createTime || a.createdAt)}
                      </p>
                    </div>
                    <span className="flex-shrink-0 ml-3 px-2 py-0.5 text-[10px] font-sans bg-amber-100 text-amber-700 rounded-full">
                      待审核
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] font-sans text-ink-400/50 py-4">暂无待审核活动</p>
            )}
          </SectionCard>

          {/* Recent Activities */}
          <SectionCard title="最近操作日志" icon={FileText} delay={0.3}
            onClick={() => navigate('/dashboard/operation-logs')}>
            {stats?.recentActivities?.length > 0 ? (
              <div className="space-y-3">
                {stats.recentActivities.slice(0, 5).map((act, i) => (
                  <div key={act.id || i} className="flex items-center justify-between py-2 px-3 rounded-lg">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-sans text-ink-800 truncate">{act.title}</p>
                      <p className="text-[11px] font-sans text-ink-400">{act.categoryName || '未分类'}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                      <span className="text-[11px] font-sans text-ink-500">{act.registrationCount || 0} 人报名</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[13px] font-sans text-ink-400/50 py-4">暂无记录</p>
            )}
          </SectionCard>
        </div>

        {/* Bottom row: quick stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={UserCheck}
            value={stats?.totalCheckins || 0}
            label="累计签到"
            color="#8b5cf6"
            delay={0.35}
          />
          <KpiCard
            icon={ClipboardList}
            value={stats?.activeCount || stats?.inProgressCount || 0}
            label="进行中活动"
            color="#06b6d4"
            delay={0.4}
          />
          <KpiCard
            icon={Users}
            value={stats?.activeOrganizers || stats?.organizerCount || 0}
            label="活跃组织者"
            color="#f59e0b"
            delay={0.45}
          />
          <KpiCard
            icon={Megaphone}
            value={stats?.avgRating ? Number(stats.avgRating).toFixed(1) : '-'}
            label="平均评分"
            color="#ef4444"
            delay={0.5}
          />
        </div>
      </div>
    </DashboardLayout>
  )
}
