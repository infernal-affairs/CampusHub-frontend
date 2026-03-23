import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Search, ShieldCheck, ShieldOff, UserPlus, UserMinus, X, ChevronLeft, ChevronRight, Unlock, Lock, KeyRound } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { userApi } from '../api/user'

const STATUS_MAP = { 0: '待激活', 1: '正常', 2: '锁定', 3: '禁用' }
const STATUS_COLOR = {
  0: 'text-yellow-600 bg-yellow-50',
  1: 'text-green-700 bg-green-50',
  2: 'text-orange-600 bg-orange-50',
  3: 'text-red-600 bg-red-50',
}
const ROLE_LABEL = { STUDENT: '学生', ORGANIZER: '组织者', ADMIN: '管理员' }

function RoleTag({ role }) {
  const colors = {
    STUDENT: 'border-ink-300 text-ink-600',
    ORGANIZER: 'border-blue-300 text-blue-600',
    ADMIN: 'border-bronze text-bronze',
  }
  return (
    <span className={`inline-block px-2 py-0.5 text-[11px] font-sans border tracking-wide ${colors[role] || 'border-ink-300 text-ink-500'}`}>
      {ROLE_LABEL[role] || role}
    </span>
  )
}

// 用户详情/操作侧滑面板
function UserPanel({ userId, onClose, onRefresh }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState('')
  const [msg, setMsg] = useState({ text: '', type: '' })

  // 分配角色表单
  const [showAssign, setShowAssign] = useState(false)
  const [assignForm, setAssignForm] = useState({ roleCode: '', staffNo: '', department: '' })

  const fetchUser = useCallback(async () => {
    setLoading(true)
    try {
      const { data: res } = await userApi.getUserDetail(userId)
      if (res.code === 200) setUser(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { fetchUser() }, [fetchUser])

  const showMsg = (text, type = 'success') => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: '', type: '' }), 2500)
  }

  const handleToggleStatus = async (targetStatus) => {
    const newStatus = targetStatus !== undefined ? targetStatus : (user.status === 1 ? 3 : 1)
    setActionLoading('status')
    try {
      const { data: res } = await userApi.updateUserStatus(userId, newStatus)
      if (res.code === 200) {
        const msgs = { 1: '已启用', 3: '已禁用' }
        showMsg(msgs[newStatus] || '操作成功')
        fetchUser()
        onRefresh()
      } else {
        showMsg(res.message, 'error')
      }
    } catch (err) {
      showMsg(err.response?.data?.message || '操作失败', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const handleUnlock = () => handleToggleStatus(1)

  const handleAssignRole = async (e) => {
    e.preventDefault()
    if (!assignForm.roleCode) return
    setActionLoading('assign')
    try {
      const { data: res } = await userApi.assignRole(userId, assignForm)
      if (res.code === 200) {
        showMsg('角色分配成功')
        setShowAssign(false)
        setAssignForm({ roleCode: '', staffNo: '', department: '' })
        fetchUser()
        onRefresh()
      } else {
        showMsg(res.message, 'error')
      }
    } catch (err) {
      showMsg(err.response?.data?.message || '操作失败', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const handleResetPassword = async () => {
    if (!window.confirm(`确定要重置用户「${user?.nickname || user?.username}」的密码吗？\n学生账号将重置为学号后6位，其他账号重置为 Abc123456`)) return
    setActionLoading('resetPwd')
    try {
      const { data: res } = await userApi.resetPassword(userId)
      if (res.code === 200) {
        showMsg('密码已重置')
      } else {
        showMsg(res.message, 'error')
      }
    } catch (err) {
      showMsg(err.response?.data?.message || '重置失败', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const handleRevokeRole = async (roleCode) => {
    setActionLoading(`revoke-${roleCode}`)
    try {
      const { data: res } = await userApi.revokeRole(userId, roleCode)
      if (res.code === 200) {
        showMsg('角色已撤销')
        fetchUser()
        onRefresh()
      } else {
        showMsg(res.message, 'error')
      }
    } catch (err) {
      showMsg(err.response?.data?.message || '操作失败', 'error')
    } finally {
      setActionLoading('')
    }
  }

  const availableRoles = ['STUDENT', 'ORGANIZER', 'ADMIN'].filter(r => !user?.roles?.includes(r))

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-ink-900/30 z-[60]"
        onClick={onClose}
      />
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="fixed right-0 inset-y-0 w-full max-w-[440px] bg-parchment-50 z-[61] shadow-2xl flex flex-col"
      >
        {/* Panel header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-parchment-300/60">
          <h3 className="font-display text-lg text-ink-900">用户详情</h3>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-700 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Message bar */}
        <AnimatePresence>
          {msg.text && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`px-6 py-2.5 text-[13px] font-sans ${msg.type === 'error' ? 'text-red-600 bg-red-50/80' : 'text-green-700 bg-green-50/80'}`}
            >
              {msg.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 size={20} className="animate-spin text-bronze" />
            </div>
          ) : user ? (
            <div className="space-y-6">
              {/* Avatar + name */}
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-ink-900 flex items-center justify-center flex-shrink-0">
                  <span className="text-base font-sans text-bronze font-medium">
                    {(user.nickname || user.username || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="text-[15px] font-sans text-ink-900 font-medium">{user.nickname || user.username}</p>
                  <p className="text-[12px] font-sans text-ink-400">{user.email}</p>
                </div>
              </div>

              {/* Info grid */}
              <div className="border border-parchment-300/50 divide-y divide-parchment-300/40">
                {[
                  ['用户名', user.username],
                  ['真实姓名', user.realName],
                  ['手机', user.phone],
                  ['性别', { 0: '未设置', 1: '男', 2: '女' }[user.gender]],
                  ['状态', <span className={`inline-block px-2 py-0.5 text-[11px] font-sans ${STATUS_COLOR[user.status]}`}>{STATUS_MAP[user.status]}</span>],
                  user.studentNo && ['学号', user.studentNo],
                  user.className && ['班级', user.className],
                  user.grade && ['年级', `大${user.grade}`],
                  user.organizerStaffNo && ['组织者工号', user.organizerStaffNo],
                  user.department && ['部门', user.department],
                  user.adminStaffNo && ['管理员工号', user.adminStaffNo],
                ].filter(Boolean).map(([label, value], idx) => (
                  <div key={idx} className="flex items-center px-4 py-3">
                    <span className="w-24 flex-shrink-0 text-[11px] font-sans text-ink-400">{label}</span>
                    <span className="text-[13px] font-sans text-ink-700">{value || <span className="text-ink-300 italic">-</span>}</span>
                  </div>
                ))}
              </div>

              {/* Roles section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-sans text-ink-400">角色</span>
                  {availableRoles.length > 0 && (
                    <button
                      onClick={() => setShowAssign(!showAssign)}
                      className="flex items-center gap-1 text-[11px] font-sans text-bronze hover:text-bronze-dark transition-colors"
                    >
                      <UserPlus size={13} />
                      分配角色
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {user.roles?.map(role => (
                    <div key={role} className="group flex items-center gap-1.5">
                      <RoleTag role={role} />
                      {user.roles.length > 1 && (
                        <button
                          onClick={() => handleRevokeRole(role)}
                          disabled={actionLoading === `revoke-${role}`}
                          className="opacity-0 group-hover:opacity-100 text-ink-400 hover:text-red-500 transition-all duration-200"
                          title="撤销此角色"
                        >
                          {actionLoading === `revoke-${role}` ? <Loader2 size={12} className="animate-spin" /> : <UserMinus size={12} />}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Assign role form */}
                <AnimatePresence>
                  {showAssign && (
                    <motion.form
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      onSubmit={handleAssignRole}
                      className="mt-4 p-4 border border-parchment-300/50 bg-parchment-100/50 space-y-3"
                    >
                      <div>
                        <label className="block text-[11px] font-sans text-ink-400 mb-1">选择角色</label>
                        <div className="flex gap-2">
                          {availableRoles.map(r => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setAssignForm({ ...assignForm, roleCode: r })}
                              className={`px-3 py-1.5 text-[12px] font-sans border transition-all duration-300 ${assignForm.roleCode === r ? 'border-bronze bg-bronze/8 text-bronze' : 'border-parchment-300 text-ink-500 hover:border-ink-400'}`}
                            >
                              {ROLE_LABEL[r]}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(assignForm.roleCode === 'ORGANIZER' || assignForm.roleCode === 'ADMIN') && (
                        <div>
                          <label className="block text-[11px] font-sans text-ink-400 mb-1">工号</label>
                          <input
                            value={assignForm.staffNo}
                            onChange={(e) => setAssignForm({ ...assignForm, staffNo: e.target.value })}
                            className="auth-input !py-2"
                            placeholder="请输入工号"
                            required
                          />
                        </div>
                      )}

                      {assignForm.roleCode === 'ORGANIZER' && (
                        <div>
                          <label className="block text-[11px] font-sans text-ink-400 mb-1">部门</label>
                          <input
                            value={assignForm.department}
                            onChange={(e) => setAssignForm({ ...assignForm, department: e.target.value })}
                            className="auth-input !py-2"
                            placeholder="所属部门/社团"
                          />
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={!assignForm.roleCode || actionLoading === 'assign'}
                        className="w-full py-2 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors disabled:opacity-40 flex items-center justify-center gap-1.5"
                      >
                        {actionLoading === 'assign' && <Loader2 size={12} className="animate-spin" />}
                        确认分配
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>

              {/* Lock info */}
              {user.status === 2 && (
                <div className="p-4 border border-orange-200 bg-orange-50/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Lock size={14} className="text-orange-600" />
                    <span className="text-[13px] font-sans text-orange-700 font-medium">账号已锁定</span>
                  </div>
                  <div className="space-y-1 text-[12px] font-sans text-orange-600">
                    {user.lockTime && <p>锁定时间：{new Date(user.lockTime).toLocaleString('zh-CN')}</p>}
                    {user.lockTime && <p>自动解锁：{new Date(new Date(user.lockTime).getTime() + 30 * 60000).toLocaleString('zh-CN')}</p>}
                    {user.loginFailCount > 0 && <p>连续失败：{user.loginFailCount} 次</p>}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-4 border-t border-parchment-300/40 flex flex-wrap gap-3">
                {user.status === 2 && (
                  <button
                    onClick={handleUnlock}
                    disabled={actionLoading === 'status'}
                    className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-sans border border-orange-200 text-orange-600 hover:bg-orange-50 transition-all duration-300 disabled:opacity-40"
                  >
                    {actionLoading === 'status' ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />}
                    手动解锁
                  </button>
                )}
                <button
                  onClick={handleResetPassword}
                  disabled={actionLoading === 'resetPwd'}
                  className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-sans border border-blue-200 text-blue-600 hover:bg-blue-50 transition-all duration-300 disabled:opacity-40"
                >
                  {actionLoading === 'resetPwd' ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                  重置密码
                </button>
                <button
                  onClick={() => handleToggleStatus()}
                  disabled={actionLoading === 'status'}
                  className={`
                    flex items-center gap-2 px-4 py-2.5 text-[13px] font-sans border transition-all duration-300
                    ${user.status === 1
                      ? 'border-red-200 text-red-600 hover:bg-red-50'
                      : 'border-green-200 text-green-700 hover:bg-green-50'
                    }
                    disabled:opacity-40
                  `}
                >
                  {actionLoading === 'status' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : user.status === 1 ? (
                    <ShieldOff size={14} />
                  ) : (
                    <ShieldCheck size={14} />
                  )}
                  {user.status === 1 ? '禁用此账号' : '启用此账号'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </motion.div>
    </>
  )
}

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState({ keyword: '', status: null, roleCode: '', pageNum: 1, pageSize: 10 })
  const [selectedUserId, setSelectedUserId] = useState(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = { pageNum: query.pageNum, pageSize: query.pageSize }
      if (query.keyword) params.keyword = query.keyword
      if (query.status !== null && query.status !== '') params.status = query.status
      if (query.roleCode) params.roleCode = query.roleCode

      const { data: res } = await userApi.listUsers(params)
      if (res.code === 200) {
        setUsers(res.data.records || [])
        setTotal(res.data.total || 0)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  const totalPages = Math.ceil(total / query.pageSize)

  const handleSearch = (e) => {
    e.preventDefault()
    setQuery({ ...query, pageNum: 1 })
  }

  return (
    <DashboardLayout>
      <div className="max-w-5xl">
        {/* Header */}
        <div className="mb-8">
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">用户管理</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={query.keyword}
              onChange={(e) => setQuery({ ...query, keyword: e.target.value })}
              placeholder="搜索用户名、姓名、邮箱、手机号..."
              className="w-full pl-9 pr-4 py-2.5 text-[13px] font-sans text-ink-800 bg-parchment-50 border border-parchment-300/60 focus:border-bronze focus:outline-none placeholder:text-ink-400 transition-colors duration-300"
            />
          </form>

          <div className="flex gap-2">
            {/* Status filter */}
            <select
              value={query.status ?? ''}
              onChange={(e) => setQuery({ ...query, status: e.target.value === '' ? null : Number(e.target.value), pageNum: 1 })}
              className="px-3 py-2.5 text-[13px] font-sans text-ink-700 bg-parchment-50 border border-parchment-300/60 focus:border-bronze focus:outline-none transition-colors duration-300 appearance-none cursor-pointer"
            >
              <option value="">全部状态</option>
              <option value="1">正常</option>
              <option value="0">待激活</option>
              <option value="2">锁定</option>
              <option value="3">禁用</option>
            </select>

            {/* Role filter */}
            <select
              value={query.roleCode}
              onChange={(e) => setQuery({ ...query, roleCode: e.target.value, pageNum: 1 })}
              className="px-3 py-2.5 text-[13px] font-sans text-ink-700 bg-parchment-50 border border-parchment-300/60 focus:border-bronze focus:outline-none transition-colors duration-300 appearance-none cursor-pointer"
            >
              <option value="">全部角色</option>
              <option value="STUDENT">学生</option>
              <option value="ORGANIZER">组织者</option>
              <option value="ADMIN">管理员</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="bg-parchment-50 border border-parchment-300/50 overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-[1fr_1fr_0.8fr_0.7fr_0.5fr] gap-4 px-6 py-3 border-b border-parchment-300/60 bg-parchment-100/50">
            {['用户', '联系方式', '角色', '状态', '操作'].map(h => (
              <span key={h} className="text-[11px] font-sans text-ink-400">{h}</span>
            ))}
          </div>

          {/* Rows */}
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 size={20} className="animate-spin text-bronze" />
            </div>
          ) : users.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-[14px] font-sans text-ink-400">暂无用户数据</p>
            </div>
          ) : (
            <div className="divide-y divide-parchment-300/40">
              {users.map((u, idx) => (
                <motion.div
                  key={u.userId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.03 }}
                  className="grid grid-cols-1 md:grid-cols-[1fr_1fr_0.8fr_0.7fr_0.5fr] gap-2 md:gap-4 px-6 py-4 hover:bg-parchment-100/50 transition-colors duration-200 cursor-pointer"
                  onClick={() => setSelectedUserId(u.userId)}
                >
                  {/* User info */}
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-ink-900 flex items-center justify-center flex-shrink-0">
                      <span className="text-[11px] font-sans text-bronze font-medium">
                        {(u.nickname || u.username || 'U').charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-sans text-ink-800 font-medium truncate">{u.nickname || u.username}</p>
                      <p className="text-[11px] font-sans text-ink-400 truncate">{u.username}</p>
                    </div>
                  </div>

                  {/* Contact */}
                  <div className="flex flex-col justify-center min-w-0">
                    <p className="text-[12px] font-sans text-ink-600 truncate">{u.email}</p>
                    <p className="text-[11px] font-sans text-ink-400">{u.phone || '-'}</p>
                  </div>

                  {/* Roles */}
                  <div className="flex items-center flex-wrap gap-1">
                    {u.roles?.map(r => <RoleTag key={r} role={r} />)}
                  </div>

                  {/* Status */}
                  <div className="flex items-center">
                    <span className={`inline-block px-2 py-0.5 text-[11px] font-sans ${STATUS_COLOR[u.status]}`}>
                      {STATUS_MAP[u.status]}
                    </span>
                  </div>

                  {/* Action hint */}
                  <div className="hidden md:flex items-center">
                    <span className="text-[11px] font-sans text-ink-400 group-hover:text-bronze transition-colors">详情 →</span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <p className="text-[12px] font-sans text-ink-400">
              共 {total} 条，第 {query.pageNum}/{totalPages} 页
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
                if (totalPages <= 5) {
                  page = i + 1
                } else if (query.pageNum <= 3) {
                  page = i + 1
                } else if (query.pageNum >= totalPages - 2) {
                  page = totalPages - 4 + i
                } else {
                  page = query.pageNum - 2 + i
                }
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

      {/* User detail panel */}
      <AnimatePresence>
        {selectedUserId && (
          <UserPanel
            userId={selectedUserId}
            onClose={() => setSelectedUserId(null)}
            onRefresh={fetchUsers}
          />
        )}
      </AnimatePresence>
    </DashboardLayout>
  )
}
