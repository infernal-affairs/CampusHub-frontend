import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Clock, MapPin, Copy, Check, Ticket } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { activityApi } from '../api/activity'

function formatDate(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function MyActivities() {
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [copiedId, setCopiedId] = useState(null)

  const fetchData = async () => {
    try {
      const { data: res } = await activityApi.getMyRegistrations()
      if (res.code === 200) setRegistrations(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchData() }, [])

  const handleCopy = (code, id) => {
    navigator.clipboard.writeText(code)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">我的活动</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
          <p className="mt-3 text-[13px] font-sans text-ink-500">已报名的活动与签到验证码</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={24} className="animate-spin text-bronze" />
          </div>
        ) : registrations.length === 0 ? (
          <div className="py-20 text-center bg-parchment-50 border border-parchment-300/50">
            <Ticket size={32} className="mx-auto text-ink-300 mb-3" />
            <p className="text-[14px] font-sans text-ink-400">暂无已报名活动</p>
            <Link to="/dashboard/activities" className="mt-3 inline-block text-[13px] font-sans text-bronze hover:text-bronze-dark transition-colors">
              去活动广场看看 →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {registrations.map((reg, idx) => (
              <motion.div
                key={reg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="bg-parchment-50 border border-parchment-300/50 hover:border-bronze/20 transition-all duration-300"
              >
                <div className="p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Activity info */}
                  <div className="flex-1 min-w-0">
                    <Link to={`/dashboard/activities/${reg.activityId}`}
                      className="font-display text-lg text-ink-900 hover:text-bronze transition-colors duration-300 line-clamp-1"
                    >
                      {reg.activityTitle || `活动 #${reg.activityId}`}
                    </Link>
                    <div className="mt-2 flex flex-wrap items-center gap-4">
                      <span className="flex items-center gap-1.5 text-[12px] font-sans text-ink-400">
                        <Clock size={12} />
                        {formatDate(reg.registeredAt)}
                      </span>
                      <span className={`px-2 py-0.5 text-[11px] font-sans ${
                        reg.status === 'REGISTERED' ? 'text-green-700 bg-green-50' :
                        reg.status === 'PENDING_REVIEW' ? 'text-yellow-600 bg-yellow-50' :
                        reg.status === 'REJECTED' ? 'text-red-600 bg-red-50' :
                        'text-ink-500 bg-parchment-200'
                      }`}>
                        {reg.status === 'REGISTERED' ? '已通过' :
                         reg.status === 'PENDING_REVIEW' ? '待审核' :
                         reg.status === 'REJECTED' ? '未通过' : reg.status}
                      </span>
                    </div>
                  </div>

                  {/* Checkin code */}
                  {reg.status === 'REGISTERED' && reg.checkinCode && (
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-[11px] font-sans text-ink-400">签到码</p>
                        <p className="font-display text-lg text-bronze tracking-[0.1em] font-medium">{reg.checkinCode}</p>
                      </div>
                      <button
                        onClick={() => handleCopy(reg.checkinCode, reg.id)}
                        className="p-2 border border-parchment-300 text-ink-400 hover:text-bronze hover:border-bronze transition-all duration-300"
                      >
                        {copiedId === reg.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
