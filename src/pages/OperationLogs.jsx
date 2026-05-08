import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, ChevronLeft, ChevronRight, Clock, User, FileText, X } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import api from '../api/auth'

const OP_TYPE_LABEL = {
  LOGIN: '登录', LOGOUT: '登出', CREATE: '创建', UPDATE: '修改', DELETE: '删除',
  APPROVE: '审批通过', REJECT: '审批驳回', LOCK: '锁定', UNLOCK: '解锁',
  ASSIGN_ROLE: '分配角色', REMOVE_ROLE: '移除角色', RESET_PASSWORD: '重置密码',
  REGISTER: '报名', CANCEL: '取消', CHECKIN: '签到', EXPORT: '导出',
}

const TARGET_TYPE_LABEL = {
  USER: '用户', ACTIVITY: '活动', REGISTRATION: '报名', ANNOUNCEMENT: '公告',
  CATEGORY: '分类', FEEDBACK: '评价', ROLE: '角色', NOTIFICATION: '通知',
}

function formatTime(str) {
  if (!str) return '-'
  return new Date(str).toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

function DetailPanel({ log, onClose }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-ink-900/30" />
      <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 250 }}
        className="relative w-full max-w-md bg-parchment-50 shadow-2xl border-l border-parchment-300 overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>
        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg text-ink-900">操作详情</h3>
            <button onClick={onClose} className="p-1.5 text-ink-400 hover:text-ink-700 transition-colors"><X size={16} /></button>
          </div>
          <div className="space-y-4 text-[13px] font-sans">
            <div><span className="text-ink-400">操作ID：</span><span className="text-ink-700">{log.id}</span></div>
            <div><span className="text-ink-400">操作者ID：</span><span className="text-ink-700">{log.userId}</span></div>
            <div><span className="text-ink-400">操作类型：</span><span className="text-ink-700">{OP_TYPE_LABEL[log.operationType] || log.operationType}</span></div>
            <div><span className="text-ink-400">目标类型：</span><span className="text-ink-700">{TARGET_TYPE_LABEL[log.targetType] || log.targetType}</span></div>
            <div><span className="text-ink-400">目标ID：</span><span className="text-ink-700">{log.targetId || '-'}</span></div>
            <div><span className="text-ink-400">IP地址：</span><span className="text-ink-700">{log.ipAddress || '-'}</span></div>
            <div><span className="text-ink-400">操作时间：</span><span className="text-ink-700">{formatTime(log.createdAt)}</span></div>
            {log.beforeValue && (
              <div>
                <p className="text-ink-400 mb-1">变更前：</p>
                <pre className="p-3 bg-parchment-100 border border-parchment-300 text-[12px] text-ink-700 whitespace-pre-wrap break-all max-h-40 overflow-y-auto">{log.beforeValue}</pre>
              </div>
            )}
            {log.afterValue && (
              <div>
                <p className="text-ink-400 mb-1">变更后：</p>
                <pre className="p-3 bg-parchment-100 border border-parchment-300 text-[12px] text-ink-700 whitespace-pre-wrap break-all max-h-40 overflow-y-auto">{log.afterValue}</pre>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default function OperationLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState(null)
  const pageSize = 20

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const { data: res } = await api.get('/admin/operation-logs', { params: { pageNum: page, pageSize } })
      if (res.code === 200) {
        setLogs(res.data.list || [])
        setTotal(res.data.total || 0)
      }
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [page])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const totalPages = Math.ceil(total / pageSize) || 1

  return (
    <DashboardLayout>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl text-ink-900">操作日志</h1>
            <p className="text-[13px] font-sans text-ink-400 mt-1">系统操作记录，共 {total} 条</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-accent" size={24} />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-20 text-[13px] font-sans text-ink-400">暂无操作日志</div>
        ) : (
          <>
            <div className="bg-parchment-50 border border-parchment-300/50 overflow-hidden">
              <table className="w-full text-[13px] font-sans">
                <thead>
                  <tr className="border-b border-parchment-300/50 text-ink-400 text-left">
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">操作者</th>
                    <th className="px-4 py-3 font-medium">操作类型</th>
                    <th className="px-4 py-3 font-medium">目标</th>
                    <th className="px-4 py-3 font-medium">IP</th>
                    <th className="px-4 py-3 font-medium">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, idx) => (
                    <motion.tr key={log.id}
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.02 }}
                      onClick={() => setSelected(log)}
                      className="border-b border-parchment-200/50 hover:bg-parchment-100/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-ink-500">{log.id}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-1.5 text-ink-700">
                          <User size={12} className="text-ink-400" />
                          {log.userId}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 text-[11px] border border-accent/30 text-accent">
                          {OP_TYPE_LABEL[log.operationType] || log.operationType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-ink-600">
                        {TARGET_TYPE_LABEL[log.targetType] || log.targetType}
                        {log.targetId ? ` #${log.targetId}` : ''}
                      </td>
                      <td className="px-4 py-3 text-ink-400">{log.ipAddress || '-'}</td>
                      <td className="px-4 py-3 text-ink-400">
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {formatTime(log.createdAt)}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-[13px] font-sans text-ink-400">
              <span>第 {page} / {totalPages} 页</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
                  className="p-2 border border-parchment-300 hover:border-accent hover:text-accent disabled:opacity-30 transition-colors">
                  <ChevronLeft size={14} />
                </button>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                  className="p-2 border border-parchment-300 hover:border-accent hover:text-accent disabled:opacity-30 transition-colors">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>

      <AnimatePresence>
        {selected && <DetailPanel log={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </DashboardLayout>
  )
}
