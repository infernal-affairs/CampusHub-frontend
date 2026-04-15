import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, CalendarDays, MapPin, Users, Bell, ClipboardList, ShieldCheck, Sparkles, TrendingUp, CheckCircle2, Megaphone } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'
import { storage } from '../utils/storage'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleString('zh-CN', {
    month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit',
  })
}

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
})

const ROLE_HOME_THEMES = {
  ADMIN: {
    hero: 'linear-gradient(135deg, #141e28 0%, #1c2d3a 30%, #1a2835 60%, #111a22 100%)',
    heroOrbs: [
      'radial-gradient(circle at 20% 30%, rgba(96,123,138,0.20) 0%, transparent 50%)',
      'radial-gradient(circle at 80% 50%, rgba(100,140,170,0.08) 0%, transparent 40%)',
    ],
    fadeBottom: '#dfe4e8',
    nameGrad: 'from-[#90c0d8] to-[#c8e0ee]',
    tagBg: 'rgba(96,123,138,0.30)',
    tagColor: '#c0d8e4',
    dotActive: 'from-[#7aaec0] to-[#a8d0e0]',
    dotShadow: 'rgba(96,123,138,0.35)',
    progressBar: 'from-[#7aaec0]/60 to-[#a8d0e0]/40',
    statGlass: 'rgba(255,255,255,0.72)',
    cardBorder: 'rgba(96,123,138,0.15)',
    cardHoverBorder: 'rgba(96,123,138,0.35)',
    accentIcon: '#607B8A',
    accentBg: 'rgba(96,123,138,0.08)',
    borderLeft: '#8aafc0',
    slideGrads: [
      'from-[#1a2633] via-[#2a3d4d] to-[#151f28]',
      'from-[#162430] via-[#243a4a] to-[#121e28]',
      'from-[#14222a] via-[#1e3a3a] to-[#0f1c22]',
      'from-[#182838] via-[#2c4455] to-[#122030]',
      'from-[#1a2a34] via-[#283e4c] to-[#142230]',
      'from-[#18242a] via-[#284040] to-[#101c20]',
    ],
    spinnerColor: 'border-t-[#7aaec0]',
  },
  ORGANIZER: {
    hero: 'linear-gradient(135deg, #10201e 0%, #182e2c 30%, #162826 60%, #0e1c1a 100%)',
    heroOrbs: [
      'radial-gradient(circle at 25% 35%, rgba(77,138,132,0.20) 0%, transparent 50%)',
      'radial-gradient(circle at 75% 50%, rgba(90,160,150,0.10) 0%, transparent 40%)',
    ],
    fadeBottom: '#d8e4e2',
    nameGrad: 'from-[#68c8b8] to-[#a0e8d8]',
    tagBg: 'rgba(77,138,132,0.30)',
    tagColor: '#a8dcd4',
    dotActive: 'from-[#58b8a8] to-[#88d4c4]',
    dotShadow: 'rgba(77,138,132,0.35)',
    progressBar: 'from-[#58b8a8]/60 to-[#88d4c4]/40',
    statGlass: 'rgba(255,255,255,0.72)',
    cardBorder: 'rgba(77,138,132,0.15)',
    cardHoverBorder: 'rgba(77,138,132,0.35)',
    accentIcon: '#4D8A84',
    accentBg: 'rgba(77,138,132,0.08)',
    borderLeft: '#6cb0a8',
    slideGrads: [
      'from-[#10201e] via-[#1e3836] to-[#0c1816]',
      'from-[#0e2422] via-[#1a3e3a] to-[#0a1c18]',
      'from-[#122420] via-[#203a34] to-[#0e1c18]',
      'from-[#14202a] via-[#1e3640] to-[#0e1820]',
      'from-[#0c1e20] via-[#183230] to-[#0a1618]',
      'from-[#121e22] via-[#1e3438] to-[#0c161a]',
    ],
    spinnerColor: 'border-t-[#58b8a8]',
  },
  STUDENT: {
    hero: 'linear-gradient(135deg, #1e1814 0%, #2c2420 30%, #28201c 60%, #181410 100%)',
    heroOrbs: [
      'radial-gradient(circle at 25% 35%, rgba(140,116,104,0.20) 0%, transparent 50%)',
      'radial-gradient(circle at 75% 50%, rgba(170,140,120,0.10) 0%, transparent 40%)',
    ],
    fadeBottom: '#e6e0dc',
    nameGrad: 'from-[#d4b49c] to-[#eedcc8]',
    tagBg: 'rgba(140,116,104,0.30)',
    tagColor: '#e0ccbc',
    dotActive: 'from-[#c0a088] to-[#d8c0a8]',
    dotShadow: 'rgba(140,116,104,0.35)',
    progressBar: 'from-[#c0a088]/60 to-[#d8c0a8]/40',
    statGlass: 'rgba(255,255,255,0.72)',
    cardBorder: 'rgba(140,116,104,0.15)',
    cardHoverBorder: 'rgba(140,116,104,0.35)',
    accentIcon: '#8C7468',
    accentBg: 'rgba(140,116,104,0.08)',
    borderLeft: '#b8a090',
    slideGrads: [
      'from-[#1e1814] via-[#362c24] to-[#161210]',
      'from-[#221a16] via-[#3c2e22] to-[#1a1410]',
      'from-[#201a18] via-[#3a302a] to-[#181412]',
      'from-[#24201a] via-[#403828] to-[#1c1812]',
      'from-[#1c1816] via-[#342a20] to-[#141010]',
      'from-[#201c18] via-[#38322a] to-[#181410]',
    ],
    spinnerColor: 'border-t-[#c0a088]',
  },
}

function getRoleKey(roles) {
  if (roles.includes('ADMIN')) return 'ADMIN'
  if (roles.includes('ORGANIZER')) return 'ORGANIZER'
  return 'STUDENT'
}

const slideVariants = {
  enter: (dir) => ({ opacity: 0, scale: 1.04, x: dir > 0 ? 40 : -40 }),
  center: { opacity: 1, scale: 1, x: 0 },
  exit: (dir) => ({ opacity: 0, scale: 0.97, x: dir > 0 ? -40 : 40 }),
}

function FeaturedCarousel({ items, navigate, theme }) {
  const [idx, setIdx] = useState(0)
  const [dir, setDir] = useState(1)
  const [paused, setPaused] = useState(false)
  const timerRef = useRef(null)
  const len = items.length

  const go = useCallback((next) => {
    setDir(next > idx ? 1 : -1)
    setIdx(next)
  }, [idx])

  const next = useCallback(() => { go((idx + 1) % len) }, [go, idx, len])
  const prev = useCallback(() => { go((idx - 1 + len) % len) }, [go, idx, len])

  useEffect(() => {
    if (paused || len <= 1) return
    timerRef.current = setInterval(() => {
      setDir(1)
      setIdx(p => (p + 1) % len)
    }, 5000)
    return () => clearInterval(timerRef.current)
  }, [paused, len])

  const a = items[idx]
  if (!a) return null
  const grad = theme.slideGrads[idx % theme.slideGrads.length]

  return (
    <div
      className="relative overflow-hidden rounded-2xl shadow-2xl"
      style={{ minHeight: 340 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <AnimatePresence custom={dir} mode="wait">
        <motion.div
          key={idx}
          custom={dir}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative cursor-pointer"
          onClick={() => navigate(`/dashboard/activities/${a.id}`)}
        >
          {a.posterUrl ? (
            <img src={a.posterUrl} alt="" className="w-full h-[340px] object-cover" />
          ) : (
            <div className={`w-full h-[340px] bg-gradient-to-br ${grad}`}>
              <div className="absolute inset-0 opacity-20"
                style={{ backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255,255,255,0.12) 0%, transparent 50%), radial-gradient(circle at 80% 20%, ${theme.accentIcon}33 0%, transparent 40%)` }} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-8 md:p-10">
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-sans font-medium tracking-wider uppercase"
                style={{ background: theme.tagBg, color: theme.tagColor, backdropFilter: 'blur(8px)' }}>
                <TrendingUp size={10} /> 热门推荐
              </span>
              <span className="text-[11px] font-sans text-white/40">{idx + 1} / {len}</span>
            </div>
            <h2 className="font-display text-[1.75rem] md:text-[2.2rem] text-white leading-tight mb-3 drop-shadow-lg">
              {a.title}
            </h2>
            {a.description && (
              <p className="text-[13px] font-sans text-white/60 line-clamp-1 max-w-[500px] mb-3">{a.description}</p>
            )}
            <div className="flex items-center gap-5 text-[12px] font-sans text-white/50">
              {a.location && (
                <span className="flex items-center gap-1.5"><MapPin size={12} />{a.location}</span>
              )}
              {a.startTime && (
                <span className="flex items-center gap-1.5"><CalendarDays size={12} />{formatDate(a.startTime)}</span>
              )}
              {a.currentParticipants > 0 && (
                <span className="flex items-center gap-1.5"><Users size={12} />{a.currentParticipants} 人报名</span>
              )}
            </div>
          </div>

          <div className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center text-white/30 hover:text-white/80 transition-colors"
            style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)' }}>
            <ArrowRight size={16} />
          </div>
        </motion.div>
      </AnimatePresence>

      {len > 1 && (
        <>
          <button onClick={(e) => { e.stopPropagation(); prev() }}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:scale-110 transition-all duration-200 z-10"
            style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)' }}>
            <ChevronLeft size={18} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); next() }}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:scale-110 transition-all duration-200 z-10"
            style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(8px)' }}>
            <ChevronRight size={18} />
          </button>
        </>
      )}

      {len > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
          {items.map((_, i) => (
            <button key={i} onClick={(e) => { e.stopPropagation(); go(i) }}
              className={`rounded-full transition-all duration-400 ${
                i === idx ? `w-7 h-[5px] bg-gradient-to-r ${theme.dotActive}` : 'w-[6px] h-[5px] bg-white/25 hover:bg-white/40'
              }`}
              style={i === idx ? { boxShadow: `0 2px 8px ${theme.dotShadow}` } : {}} />
          ))}
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5">
        <motion.div
          key={idx}
          className={`h-full bg-gradient-to-r ${theme.progressBar}`}
          initial={{ width: '0%' }}
          animate={{ width: paused ? undefined : '100%' }}
          transition={{ duration: 5, ease: 'linear' }}
        />
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, value, label, color, delay }) {
  return (
    <motion.div {...fade(delay)} className="text-center">
      <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl mb-2.5"
        style={{ background: `${color}15` }}>
        <Icon size={20} style={{ color }} />
      </div>
      <p className="text-[1.75rem] font-display font-semibold text-ink-900">{value}</p>
      <p className="text-[11px] font-sans text-ink-400 tracking-wide">{label}</p>
    </motion.div>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const user = storage.getUser()
  const roles = user?.roles || []
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const roleKey = getRoleKey(roles)
  const t = ROLE_HOME_THEMES[roleKey]

  useEffect(() => {
    ;(async () => {
      try {
        const { data: res } = await activityApi.getHomeData()
        if (res.code === 200) setData(res.data)
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    })()
  }, [])

  const displayName = user?.nickname || user?.username || '同学'
  const today = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })

  return (
    <DashboardLayout>
      <div className="relative min-h-screen overflow-hidden">

        {/* Role-themed dark hero background */}
        <div className="absolute top-0 left-0 right-0 h-[520px] pointer-events-none"
          style={{ background: t.hero }}>
          <div className="absolute inset-0"
            style={{ backgroundImage: t.heroOrbs.join(', ') }} />
          <div className="absolute bottom-0 left-0 right-0 h-40"
            style={{ background: `linear-gradient(to top, ${t.fadeBottom} 0%, transparent 100%)` }} />
        </div>

        <div className="relative max-w-[980px] mx-auto px-6 pt-12 pb-10">

          {/* Hero */}
          <motion.div {...fade(0)} className="mb-10">
            <p className="text-[13px] font-sans text-white/40 tracking-wide mb-3">{today}</p>
            <h1 className="font-display text-[2.5rem] md:text-[3.2rem] font-medium text-white leading-[1.12] mb-4">
              {getGreeting()}，<span className={`bg-gradient-to-r ${t.nameGrad} bg-clip-text text-transparent`}>{displayName}</span>
            </h1>
            {data?.stats && (
              <p className="text-[15px] font-sans text-white/45 leading-relaxed max-w-[520px]">
                {data.upcoming?.length > 0
                  ? `你有 ${data.upcoming.length} 场活动即将开始，记得准时参加。`
                  : '当前没有即将开始的活动，去活动广场看看吧。'}
              </p>
            )}
          </motion.div>

          {/* Featured Carousel */}
          {data?.featured?.length > 0 && (
            <motion.div {...fade(0.15)} className="mb-12">
              <FeaturedCarousel items={data.featured} navigate={navigate} theme={t} />
            </motion.div>
          )}

          {/* Stats Bar */}
          {data?.stats && (
            <motion.div {...fade(0.25)} className="mb-10">
              <div className="rounded-2xl p-6 shadow-lg border"
                style={{ background: t.statGlass, backdropFilter: 'blur(20px)', borderColor: t.cardBorder }}>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <StatCard icon={CalendarDays} value={data.stats.registeredCount || 0} label="已报名活动" color={t.accentIcon} delay={0.3} />
                  <StatCard icon={CheckCircle2} value={data.stats.checkinCount || 0} label="累计签到" color="#10b981" delay={0.35} />
                  {roles.includes('ORGANIZER') ? (
                    <StatCard icon={ClipboardList} value={data.stats.createdCount || 0} label="已创建活动" color={t.accentIcon} delay={0.4} />
                  ) : roles.includes('ADMIN') ? (
                    <StatCard icon={ShieldCheck} value={data.stats.pendingAuditCount || 0} label="待审核" color={t.accentIcon} delay={0.4} />
                  ) : (
                    <StatCard icon={TrendingUp} value={data.featured?.length || 0} label="热门活动" color={t.accentIcon} delay={0.4} />
                  )}
                  <StatCard icon={Bell} value={data.stats.unreadNotifications || 0} label="未读消息" color="#ef4444" delay={0.45} />
                </div>
              </div>
            </motion.div>
          )}

          {/* Content Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">

            {/* Upcoming */}
            <motion.div {...fade(0.35)}
              className="group rounded-2xl p-6 cursor-pointer shadow-sm hover:shadow-md transition-all duration-300"
              style={{ background: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(12px)', border: `1px solid ${t.cardBorder}` }}
              onMouseEnter={e => e.currentTarget.style.borderColor = t.cardHoverBorder}
              onMouseLeave={e => e.currentTarget.style.borderColor = t.cardBorder}
              onClick={() => navigate('/dashboard/my-activities')}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: t.accentBg }}>
                    <CalendarDays size={16} style={{ color: t.accentIcon }} />
                  </div>
                  <span className="text-[13px] font-sans font-medium text-ink-700">即将开始</span>
                </div>
                <ArrowRight size={14} className="text-ink-300 group-hover:translate-x-0.5 transition-all" style={{ '--tw-text-opacity': 1 }} />
              </div>
              {data?.upcoming?.length > 0 ? (
                <div className="space-y-3">
                  {data.upcoming.map((a, i) => (
                    <div key={i} className="pl-3" style={{ borderLeft: `2px solid ${t.borderLeft}` }}>
                      <p className="text-[13px] font-sans text-ink-800 leading-snug mb-0.5">{a.title}</p>
                      <p className="text-[11px] font-sans text-ink-400">
                        {a.startTime ? formatDate(a.startTime) : ''}
                        {a.location ? ` · ${a.location}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] font-sans text-ink-400/50 pl-3">暂无即将开始的活动</p>
              )}
            </motion.div>

            {/* Latest Announcement */}
            <motion.div {...fade(0.4)}
              className="group rounded-2xl p-6 cursor-pointer shadow-sm hover:shadow-md transition-all duration-300"
              style={{ background: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(12px)', border: `1px solid ${t.cardBorder}` }}
              onMouseEnter={e => e.currentTarget.style.borderColor = t.cardHoverBorder}
              onMouseLeave={e => e.currentTarget.style.borderColor = t.cardBorder}
              onClick={() => navigate('/dashboard/announcements')}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: t.accentBg }}>
                    <Megaphone size={16} style={{ color: t.accentIcon }} />
                  </div>
                  <span className="text-[13px] font-sans font-medium text-ink-700">最新公告</span>
                </div>
                <ArrowRight size={14} className="text-ink-300 group-hover:translate-x-0.5 transition-all" />
              </div>
              {data?.latestAnnouncement ? (
                <div className="pl-3" style={{ borderLeft: `2px solid ${t.borderLeft}` }}>
                  <p className="text-[13px] font-sans text-ink-800 leading-snug mb-1.5">{data.latestAnnouncement.title}</p>
                  <p className="text-[11px] font-sans text-ink-400 line-clamp-2 leading-relaxed">
                    {data.latestAnnouncement.content?.replace(/<[^>]*>/g, '').slice(0, 80)}
                  </p>
                </div>
              ) : (
                <p className="text-[13px] font-sans text-ink-400/50 pl-3">暂无公告</p>
              )}
            </motion.div>

            {/* Quick Action */}
            <motion.div {...fade(0.45)}
              className="group rounded-2xl p-6 cursor-pointer shadow-sm hover:shadow-md transition-all duration-300"
              style={{ background: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(12px)', border: `1px solid ${t.cardBorder}` }}
              onMouseEnter={e => e.currentTarget.style.borderColor = t.cardHoverBorder}
              onMouseLeave={e => e.currentTarget.style.borderColor = t.cardBorder}
              onClick={() => {
                if (roles.includes('ADMIN')) navigate('/dashboard/audit')
                else if (roles.includes('ORGANIZER')) navigate('/dashboard/activity-manage')
                else navigate('/dashboard/activities')
              }}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: t.accentBg }}>
                    {roles.includes('ADMIN') ? <ShieldCheck size={16} style={{ color: t.accentIcon }} /> :
                     roles.includes('ORGANIZER') ? <ClipboardList size={16} style={{ color: t.accentIcon }} /> :
                     <Sparkles size={16} style={{ color: t.accentIcon }} />}
                  </div>
                  <span className="text-[13px] font-sans font-medium text-ink-700">
                    {roles.includes('ADMIN') ? '活动审核' : roles.includes('ORGANIZER') ? '活动管理' : '探索活动'}
                  </span>
                </div>
                <ArrowRight size={14} className="text-ink-300 group-hover:translate-x-0.5 transition-all" />
              </div>
              <div className="pl-3" style={{ borderLeft: `2px solid ${t.borderLeft}` }}>
                <p className="text-[13px] font-sans text-ink-700 mb-1">
                  {roles.includes('ADMIN')
                    ? `${data?.stats?.pendingAuditCount || 0} 个活动等待审核`
                    : roles.includes('ORGANIZER')
                    ? `已创建 ${data?.stats?.createdCount || 0} 场活动`
                    : '发现校园里正在发生的精彩'}
                </p>
                <p className="text-[11px] font-sans text-ink-400">点击前往 →</p>
              </div>
            </motion.div>
          </div>

        </div>

        {/* Loading */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <div className={`w-8 h-8 border-2 border-white/20 ${t.spinnerColor} rounded-full animate-spin`} />
          </div>
        )}

      </div>
    </DashboardLayout>
  )
}
