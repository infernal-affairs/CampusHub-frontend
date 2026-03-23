import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, MapPin, Clock, Users, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'

const STATUS_LABEL = {
  APPROVED: '报名中',
  REGISTRATION_CLOSED: '报名截止',
  IN_PROGRESS: '进行中',
  FINISHED: '已结束',
}
const STATUS_COLOR = {
  APPROVED: 'text-green-700 bg-green-50',
  REGISTRATION_CLOSED: 'text-orange-600 bg-orange-50',
  IN_PROGRESS: 'text-blue-600 bg-blue-50',
  FINISHED: 'text-ink-500 bg-parchment-200',
}

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function ActivityList() {
  const [activities, setActivities] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [query, setQuery] = useState({ categoryId: '', keyword: '', pageNum: 1, pageSize: 9 })

  const fetchCategories = async () => {
    try {
      const { data: res } = await activityApi.listCategories()
      if (res.code === 200) setCategories(res.data || [])
    } catch (e) { /* ignore */ }
  }

  const fetchActivities = useCallback(async () => {
    setLoading(true)
    try {
      const params = { pageNum: query.pageNum, pageSize: query.pageSize }
      if (query.categoryId) params.categoryId = query.categoryId
      if (query.keyword) params.keyword = query.keyword
      const { data: res } = await activityApi.listPublic(params)
      if (res.code === 200) {
        setActivities(res.data?.records || [])
        setTotal(res.data?.total || 0)
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [query])

  useEffect(() => { fetchCategories() }, [])
  useEffect(() => { fetchActivities() }, [fetchActivities])

  const totalPages = Math.ceil(total / query.pageSize)

  return (
    <DashboardLayout>
      <div className="max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">活动广场</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
        </div>

        {/* Category filter bar */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <button
            onClick={() => setQuery({ ...query, categoryId: '', pageNum: 1 })}
            className={`px-4 py-1.5 text-[12px] font-sans border transition-all duration-300 ${
              !query.categoryId ? 'border-bronze bg-bronze/8 text-bronze' : 'border-parchment-300 text-ink-500 hover:border-ink-400'
            }`}
          >
            全部
          </button>
          {[...categories].sort((a, b) => {
            if (a.enabled === b.enabled) return (a.sortOrder || 0) - (b.sortOrder || 0)
            return a.enabled === 1 ? -1 : 1
          }).map(c => (
            <button
              key={c.id}
              disabled={c.enabled !== 1}
              onClick={() => c.enabled === 1 && setQuery({ ...query, categoryId: c.id, pageNum: 1 })}
              className={`px-4 py-1.5 text-[12px] font-sans border transition-all duration-300 ${
                c.enabled !== 1
                  ? 'border-parchment-200 text-ink-300 bg-parchment-100 cursor-not-allowed line-through'
                  : query.categoryId === c.id
                    ? 'border-bronze bg-bronze/8 text-bronze'
                    : 'border-parchment-300 text-ink-500 hover:border-ink-400'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="mb-6">
          <form onSubmit={(e) => { e.preventDefault(); setQuery({ ...query, pageNum: 1 }) }} className="relative max-w-md">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={query.keyword}
              onChange={(e) => setQuery({ ...query, keyword: e.target.value })}
              placeholder="搜索活动名称..."
              className="w-full pl-9 pr-4 py-2.5 text-[13px] font-sans text-ink-800 bg-parchment-50 border border-parchment-300/60 focus:border-bronze focus:outline-none placeholder:text-ink-400 transition-colors duration-300"
            />
          </form>
        </div>

        {/* Activity Grid */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : activities.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-[14px] font-sans text-ink-400">暂无活动</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {activities.map((act, idx) => (
              <motion.div
                key={act.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
              >
                <Link
                  to={`/dashboard/activities/${act.id}`}
                  className="block bg-parchment-50 border border-parchment-300/50 hover:border-bronze/30 transition-all duration-300 group overflow-hidden"
                >
                  {act.posterUrl && (
                    <div className="w-full h-36 overflow-hidden">
                      <img src={act.posterUrl} alt={act.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                  )}
                  <div className="p-5">
                    {/* Category + Status */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-sans text-ink-400">
                        {act.categoryName || '未分类'}
                      </span>
                      <span className={`px-2 py-0.5 text-[11px] font-sans ${STATUS_COLOR[act.status] || 'text-ink-500 bg-parchment-200'}`}>
                        {STATUS_LABEL[act.status] || act.status}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="font-display text-lg text-ink-900 leading-snug mb-3 group-hover:text-bronze transition-colors duration-300 line-clamp-2">
                      {act.title}
                    </h3>

                    {/* Description */}
                    <p className="text-[13px] font-sans text-ink-500 leading-relaxed mb-4 line-clamp-2">
                      {act.description || '暂无描述'}
                    </p>

                    {/* Meta */}
                    <div className="space-y-1.5 pt-3 border-t border-parchment-300/40">
                      <div className="flex items-center gap-2 text-[12px] font-sans text-ink-400">
                        <Clock size={13} strokeWidth={1.5} />
                        <span>{formatDate(act.startTime)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[12px] font-sans text-ink-400">
                        <MapPin size={13} strokeWidth={1.5} />
                        <span className="truncate">{act.location || '-'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[12px] font-sans text-ink-400">
                        <Users size={13} strokeWidth={1.5} />
                        <span>{act.currentParticipants || 0}{act.maxParticipants > 0 ? ` / ${act.maxParticipants}` : ''} 人</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between">
            <p className="text-[12px] font-sans text-ink-400">
              共 {total} 项，第 {query.pageNum}/{totalPages} 页
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setQuery({ ...query, pageNum: query.pageNum - 1 })}
                disabled={query.pageNum <= 1}
                className="p-2 text-ink-500 hover:text-ink-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let page
                if (totalPages <= 5) page = i + 1
                else if (query.pageNum <= 3) page = i + 1
                else if (query.pageNum >= totalPages - 2) page = totalPages - 4 + i
                else page = query.pageNum - 2 + i
                return (
                  <button
                    key={page}
                    onClick={() => setQuery({ ...query, pageNum: page })}
                    className={`w-8 h-8 text-[13px] font-sans transition-colors duration-200 ${query.pageNum === page ? 'bg-ink-900 text-parchment-50' : 'text-ink-500 hover:text-ink-800'}`}
                  >
                    {page}
                  </button>
                )
              })}
              <button
                onClick={() => setQuery({ ...query, pageNum: query.pageNum + 1 })}
                disabled={query.pageNum >= totalPages}
                className="p-2 text-ink-500 hover:text-ink-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
