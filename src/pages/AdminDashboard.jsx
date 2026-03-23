import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Loader2, Users, CalendarDays, UserCheck, ClipboardList, TrendingUp, BarChart3 } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { statsApi } from '../api/stats'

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

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data: res } = await statsApi.adminDashboard()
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

  const categoryStats = stats.categoryStats || []
  const maxCatVal = Math.max(...categoryStats.map(c => c.count || c.activityCount || 0), 1)

  return (
    <DashboardLayout>
      <div className="max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">数据统计</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">系统运营数据概览</p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Users} label="总用户数" value={stats.totalUsers} delay={1} accent />
          <StatCard icon={CalendarDays} label="总活动数" value={stats.totalActivities} delay={2} />
          <StatCard icon={ClipboardList} label="总报名数" value={stats.totalRegistrations} delay={3} />
          <StatCard icon={UserCheck} label="总签到数" value={stats.totalCheckins} delay={4} />
        </div>

        {/* Second row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={TrendingUp} label="待审核" value={stats.pendingAuditCount} delay={5} />
          <StatCard icon={CalendarDays} label="进行中" value={stats.activeCount || stats.inProgressCount} delay={6} />
          <StatCard icon={BarChart3} label="平均评分" value={stats.avgRating ? Number(stats.avgRating).toFixed(1) : '-'} delay={7} accent />
          <StatCard icon={Users} label="活跃组织者" value={stats.activeOrganizers || stats.organizerCount} delay={8} />
        </div>

        {/* Charts area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category distribution - Donut Chart */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-5">分类活动分布</h3>
            {categoryStats.length === 0 ? (
              <p className="text-[13px] font-sans text-ink-400 py-4">暂无数据</p>
            ) : (
              (() => {
                const total = categoryStats.reduce((s, c) => s + (c.count || 0), 0)
                const palette = [
                  '#96784B', '#7D6B5D', '#8A9A5B', '#6E8898',
                  '#A67B5B', '#8C7E6A', '#9B8E82', '#7A8B8B',
                  '#A0855A', '#857B6E',
                ]
                const R = 80, r = 50, cx = 100, cy = 100
                let cum = -90
                const arcs = categoryStats.map((cat, idx) => {
                  const val = cat.count || 0
                  const angle = total > 0 ? (val / total) * 360 : 0
                  const startRad = (cum * Math.PI) / 180
                  const endRad = ((cum + angle) * Math.PI) / 180
                  const ox1 = cx + R * Math.cos(startRad), oy1 = cy + R * Math.sin(startRad)
                  const ox2 = cx + R * Math.cos(endRad), oy2 = cy + R * Math.sin(endRad)
                  const ix2 = cx + r * Math.cos(endRad), iy2 = cy + r * Math.sin(endRad)
                  const ix1 = cx + r * Math.cos(startRad), iy1 = cy + r * Math.sin(startRad)
                  const lg = angle > 180 ? 1 : 0
                  const d = `M${ox1},${oy1} A${R},${R} 0 ${lg},1 ${ox2},${oy2} L${ix2},${iy2} A${r},${r} 0 ${lg},0 ${ix1},${iy1} Z`
                  cum += angle
                  return { d, color: palette[idx % palette.length], cat, val, idx }
                })
                return (
                  <div className="flex items-center gap-8">
                    <div className="relative flex-shrink-0">
                      <svg viewBox="0 0 200 200" className="w-44 h-44">
                        <defs>
                          <filter id="donut-shadow" x="-10%" y="-10%" width="120%" height="120%">
                            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#3D3024" floodOpacity="0.08" />
                          </filter>
                        </defs>
                        <g filter="url(#donut-shadow)">
                          {arcs.map(a => (
                            <path key={a.idx} d={a.d} fill={a.color} stroke="#FDFAF5" strokeWidth="2"
                              style={{ transition: 'opacity 0.3s' }}
                              className="hover:opacity-80"
                            />
                          ))}
                        </g>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="font-display text-2xl font-medium text-ink-900 leading-none">{total}</span>
                        <span className="text-[10px] font-sans text-ink-400 mt-0.5">总活动</span>
                      </div>
                    </div>
                    <div className="space-y-2 min-w-0 flex-1">
                      {arcs.map(a => {
                        const pct = total > 0 ? Math.round((a.val / total) * 100) : 0
                        return (
                          <div key={a.idx} className="flex items-center gap-2.5">
                            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: a.color }} />
                            <span className="text-[12px] font-sans text-ink-700 truncate flex-1">{a.cat.categoryName || '未分类'}</span>
                            <span className="text-[12px] font-sans text-ink-900 font-medium tabular-nums w-6 text-right">{a.val}</span>
                            <span className="text-[11px] font-sans text-ink-400 tabular-nums w-10 text-right">{pct}%</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })()
            )}
          </motion.div>

          {/* Status breakdown */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-5">活动状态分布</h3>
            {stats.statusStats && stats.statusStats.length > 0 ? (
              <div className="space-y-2.5">
                {stats.statusStats.map((s, idx) => {
                  const statusLabels = {
                    DRAFT: '草稿', PENDING_AUDIT: '待审核', APPROVED: '报名中', REJECTED: '已驳回',
                    IN_PROGRESS: '进行中', FINISHED: '已结束', CANCELLED: '已取消',
                  }
                  const maxStatusVal = Math.max(...stats.statusStats.map(x => x.count || 0), 1)
                  return (
                    <BarItem
                      key={s.status || idx}
                      label={statusLabels[s.status] || s.status || '未知'}
                      value={s.count || 0}
                      max={maxStatusVal}
                      delay={idx}
                    />
                  )
                })}
              </div>
            ) : (
              <p className="text-[13px] font-sans text-ink-400 py-4">暂无数据</p>
            )}
          </motion.div>
        </div>

        {/* Recent activity summary */}
        {stats.recentActivities && stats.recentActivities.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="mt-6 bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-4">近期活动</h3>
            <div className="divide-y divide-parchment-300/40">
              {stats.recentActivities.map((act, idx) => (
                <div key={act.id || idx} className="flex items-center justify-between py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-sans text-ink-800 font-medium truncate">{act.title}</p>
                    <p className="text-[11px] font-sans text-ink-400">{act.categoryName || '未分类'}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    <span className="text-[12px] font-sans text-ink-500">
                      {act.registrationCount || 0} 人报名
                    </span>
                    <span className="text-[12px] font-sans text-ink-500">
                      {act.checkinCount || 0} 签到
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  )
}
