import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Check, Pen, Lock, X, Camera } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import WeatherCard from '../components/WeatherCard'
import DailyQuote from '../components/DailyQuote'
import { userApi } from '../api/user'
import { storage } from '../utils/storage'

const GENDER_MAP = { 0: '未设置', 1: '男', 2: '女' }
const STATUS_MAP = { 0: '待激活', 1: '正常', 2: '锁定', 3: '禁用' }
const GRADE_MAP = { 1: '大一', 2: '大二', 3: '大三', 4: '大四' }

const FIELD_LABELS = {
  username: '用户名',
  email: '邮箱',
  phone: '手机号',
  realName: '真实姓名',
  nickname: '昵称',
  gender: '性别',
  studentNo: '学号',
  className: '班级',
  grade: '年级',
  organizerStaffNo: '工号',
  department: '所属部门',
  adminStaffNo: '管理员工号',
}

function InfoRow({ label, value, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, delay: delay * 0.05, ease: 'easeOut' }}
      className="flex items-baseline py-3.5 border-b border-parchment-300/40 last:border-0"
    >
      <span className="w-28 flex-shrink-0 text-[11px] font-sans text-ink-400">
        {label}
      </span>
      <span className="text-[14px] font-sans text-ink-800">
        {value || <span className="text-ink-300 italic text-[13px]">未设置</span>}
      </span>
    </motion.div>
  )
}

function EditField({ label, value, onChange, type = 'text' }) {
  if (type === 'gender') {
    return (
      <div className="py-3 border-b border-parchment-300/40">
        <label className="block text-[11px] font-sans text-ink-400 mb-2">
          {label}
        </label>
        <div className="flex gap-3">
          {[{ v: 1, l: '男' }, { v: 2, l: '女' }, { v: 0, l: '保密' }].map(opt => (
            <button
              key={opt.v}
              type="button"
              onClick={() => onChange(opt.v)}
              className={`
                px-4 py-1.5 text-[13px] font-sans border transition-all duration-300
                ${value === opt.v
                  ? 'border-bronze bg-bronze/8 text-bronze'
                  : 'border-parchment-300 text-ink-500 hover:border-ink-400'
                }
              `}
            >
              {opt.l}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="py-3 border-b border-parchment-300/40">
      <label className="block text-[11px] font-sans text-ink-400 tracking-[0.08em] uppercase mb-1">
        {label}
      </label>
      <input
        type={type}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="auth-input !py-2"
        placeholder={`请输入${label}`}
      />
    </div>
  )
}

function PasswordModal({ onClose }) {
  const [form, setForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.oldPassword || !form.newPassword || !form.confirmPassword) {
      setError('请填写所有字段')
      return
    }
    setLoading(true)
    try {
      const { data: res } = await userApi.changePassword(form)
      if (res.code === 200) {
        setSuccess(true)
        setTimeout(onClose, 1500)
      } else {
        setError(res.message)
      }
    } catch (err) {
      setError(err.response?.data?.message || '操作失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-ink-900/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="bg-parchment-50 w-full max-w-[400px] p-8 shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-ink-400 hover:text-ink-700 transition-colors">
          <X size={18} />
        </button>

        <h3 className="font-display text-xl text-ink-900 mb-1">修改密码</h3>
        <div className="w-8 h-px bg-bronze/40 mb-6" />

        {success ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-8 text-center"
          >
            <div className="mx-auto w-10 h-10 rounded-full bg-green-50 flex items-center justify-center mb-3">
              <Check size={18} className="text-green-600" />
            </div>
            <p className="text-[14px] font-sans text-ink-700">密码修改成功</p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-1">
            <EditField label="原密码" value={form.oldPassword} onChange={(v) => setForm({ ...form, oldPassword: v })} type="password" />
            <EditField label="新密码" value={form.newPassword} onChange={(v) => setForm({ ...form, newPassword: v })} type="password" />
            <EditField label="确认新密码" value={form.confirmPassword} onChange={(v) => setForm({ ...form, confirmPassword: v })} type="password" />

            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[13px] text-red-500 font-sans pt-2">
                {error}
              </motion.p>
            )}

            <div className="pt-4">
              <button type="submit" disabled={loading} className="auth-btn flex items-center justify-center gap-2">
                {loading && <Loader2 size={14} className="animate-spin" />}
                {loading ? '提交中...' : '确认修改'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}

export default function Profile() {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [pwdModal, setPwdModal] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)

  const fetchProfile = async () => {
    try {
      const { data: res } = await userApi.getProfile()
      if (res.code === 200) {
        setProfile(res.data)
        setEditForm({
          nickname: res.data.nickname,
          phone: res.data.phone,
          realName: res.data.realName,
          gender: res.data.gender,
          avatar: res.data.avatar,
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchProfile() }, [])

  const handleSave = async () => {
    setSaving(true)
    setSaveMsg('')
    try {
      const { data: res } = await userApi.updateProfile(editForm)
      if (res.code === 200) {
        setSaveMsg('保存成功')
        setEditing(false)
        // 重新拉取最新profile后更新本地存储，通知 DashboardLayout 同步头像
        try {
          const { data: fresh } = await userApi.getProfile()
          if (fresh.code === 200) {
            setProfile(fresh.data)
            const u = storage.getUser()
            if (u) {
              u.nickname = fresh.data.nickname
              u.avatar = fresh.data.avatar
              storage.setUser(u)
              window.dispatchEvent(new CustomEvent('storage:user'))
            }
          }
        } catch (_) { }
        fetchProfile()
        setTimeout(() => setSaveMsg(''), 2000)
      } else {
        setSaveMsg(res.message)
      }
    } catch (err) {
      setSaveMsg(err.response?.data?.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 size={24} className="animate-spin text-bronze" />
        </div>
      </DashboardLayout>
    )
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <p className="text-[14px] font-sans text-ink-500">无法加载个人资料，请检查网络连接</p>
          <button
            onClick={() => { setLoading(true); fetchProfile() }}
            className="px-4 py-2 text-[13px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300"
          >
            重试
          </button>
        </div>
      </DashboardLayout>
    )
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setSaveMsg('仅支持上传图片文件')
      setTimeout(() => setSaveMsg(''), 2000)
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setSaveMsg('文件大小不能超过10MB')
      setTimeout(() => setSaveMsg(''), 2000)
      return
    }
    setAvatarUploading(true)
    try {
      const { data: res } = await userApi.uploadAvatar(file)
      if (res.code === 200 && res.data?.url) {
        setEditForm(prev => ({ ...prev, avatar: res.data.url }))
        setSaveMsg('头像上传成功，点击保存生效')
        setTimeout(() => setSaveMsg(''), 3000)
      } else {
        setSaveMsg(res.message || '上传失败')
        setTimeout(() => setSaveMsg(''), 2000)
      }
    } catch (err) {
      setSaveMsg('头像上传失败')
      setTimeout(() => setSaveMsg(''), 2000)
    } finally {
      setAvatarUploading(false)
    }
  }

  const avatarUrl = editing ? editForm.avatar : profile?.avatar
  const displayName = profile?.nickname || profile?.username || 'U'

  const p = profile

  return (
    <DashboardLayout>
      {/* Header */}
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="font-display text-[1.75rem] font-medium text-ink-900 leading-tight">个人资料</h2>
          <div className="mt-2 w-10 h-px bg-bronze/40" />
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setPwdModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-sans text-ink-500 border border-parchment-300 hover:border-ink-400 hover:text-ink-700 transition-all duration-300"
          >
            <Lock size={13} />
            修改密码
          </button>
          {!editing ? (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300"
            >
              <Pen size={13} />
              编辑
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(false)}
                className="px-3 py-1.5 text-[12px] font-sans text-ink-500 border border-parchment-300 hover:border-ink-400 transition-colors duration-300"
              >
                取消
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-sans text-parchment-50 bg-ink-900 hover:bg-ink-700 transition-colors duration-300 disabled:opacity-40"
              >
                {saving && <Loader2 size={12} className="animate-spin" />}
                保存
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Save message */}
      <AnimatePresence>
        {saveMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mb-4 px-4 py-2.5 text-[13px] font-sans ${saveMsg === '保存成功' ? 'text-green-700 bg-green-50/60' : 'text-red-600 bg-red-50/60'}`}
          >
            {saveMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Two-column layout */}
      <div className="flex flex-col xl:flex-row xl:items-stretch gap-6">
        {/* Left: Profile sections */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* 头像区域 */}
          <section className="bg-parchment-50 p-6 lg:p-8 border border-parchment-300/50">
            <h3 className="text-[11px] font-sans text-ink-400 mb-4">个人头像</h3>
            <div className="flex items-center gap-5">
              <div className="relative group">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="头像" className="w-20 h-20 rounded-full object-cover border-2 border-parchment-300/60" />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-ink-900 flex items-center justify-center border-2 border-parchment-300/60">
                    <span className="text-2xl font-display text-bronze font-medium">
                      {displayName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                {editing && (
                  <label className="absolute inset-0 rounded-full bg-ink-900/50 flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {avatarUploading ? (
                      <Loader2 size={20} className="animate-spin text-parchment-50" />
                    ) : (
                      <Camera size={20} className="text-parchment-50" />
                    )}
                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={avatarUploading} />
                  </label>
                )}
              </div>
              <div>
                <p className="text-[14px] font-sans text-ink-800 font-medium">{displayName}</p>
                <p className="text-[12px] font-sans text-ink-400 mt-0.5">{p.email}</p>
                {editing && (
                  <p className="text-[11px] font-sans text-ink-400 mt-2">点击头像更换，支持 JPG/PNG，最大 10MB</p>
                )}
              </div>
            </div>
          </section>

          {/* 基本信息 */}
          <section className="bg-parchment-50 p-6 lg:p-8 border border-parchment-300/50">
            <h3 className="text-[11px] font-sans text-ink-400 mb-4">基本信息</h3>
            {editing ? (
              <div className="space-y-1">
                <InfoRow label={FIELD_LABELS.username} value={p.username} />
                <InfoRow label={FIELD_LABELS.email} value={p.email} />
                <EditField label={FIELD_LABELS.nickname} value={editForm.nickname} onChange={(v) => setEditForm({ ...editForm, nickname: v })} />
                <EditField label={FIELD_LABELS.realName} value={editForm.realName} onChange={(v) => setEditForm({ ...editForm, realName: v })} />
                <EditField label={FIELD_LABELS.phone} value={editForm.phone} onChange={(v) => setEditForm({ ...editForm, phone: v })} />
                <EditField label={FIELD_LABELS.gender} value={editForm.gender} onChange={(v) => setEditForm({ ...editForm, gender: v })} type="gender" />
              </div>
            ) : (
              <>
                <InfoRow label={FIELD_LABELS.username} value={p.username} delay={1} />
                <InfoRow label={FIELD_LABELS.email} value={p.email} delay={2} />
                <InfoRow label={FIELD_LABELS.nickname} value={p.nickname} delay={3} />
                <InfoRow label={FIELD_LABELS.realName} value={p.realName} delay={4} />
                <InfoRow label={FIELD_LABELS.phone} value={p.phone} delay={5} />
                <InfoRow label={FIELD_LABELS.gender} value={GENDER_MAP[p.gender]} delay={6} />
                <InfoRow label="状态" value={STATUS_MAP[p.status]} delay={7} />
              </>
            )}
          </section>

          {/* 角色信息 */}
          <section className="bg-parchment-50 p-6 lg:p-8 border border-parchment-300/50">
            <h3 className="text-[11px] font-sans text-ink-400 mb-4">角色信息</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {p.roles?.map(role => (
                <span
                  key={role}
                  className="px-3 py-1 text-[12px] font-sans tracking-wide border border-bronze/30 text-bronze bg-bronze/5"
                >
                  {role === 'STUDENT' ? '学生' : role === 'ORGANIZER' ? '组织者' : role === 'ADMIN' ? '管理员' : role}
                </span>
              ))}
            </div>

            {/* 学生信息 */}
            {p.roles?.includes('STUDENT') && (
              <div className="mt-4 pt-4 border-t border-parchment-300/40">
                <p className="text-[11px] font-sans text-ink-400 mb-2">学生信息</p>
                <InfoRow label={FIELD_LABELS.studentNo} value={p.studentNo} delay={1} />
                <InfoRow label={FIELD_LABELS.className} value={p.className} delay={2} />
                <InfoRow label={FIELD_LABELS.grade} value={p.grade ? GRADE_MAP[p.grade] : null} delay={3} />
              </div>
            )}

            {/* 组织者信息 */}
            {p.roles?.includes('ORGANIZER') && (
              <div className="mt-4 pt-4 border-t border-parchment-300/40">
                <p className="text-[11px] font-sans text-ink-400 mb-2">组织者信息</p>
                <InfoRow label={FIELD_LABELS.organizerStaffNo} value={p.organizerStaffNo} delay={1} />
                <InfoRow label={FIELD_LABELS.department} value={p.department} delay={2} />
              </div>
            )}

            {/* 管理员信息 */}
            {p.roles?.includes('ADMIN') && (
              <div className="mt-4 pt-4 border-t border-parchment-300/40">
                <p className="text-[11px] font-sans text-ink-400 mb-2">管理员信息</p>
                <InfoRow label={FIELD_LABELS.adminStaffNo} value={p.adminStaffNo} delay={1} />
              </div>
            )}
          </section>
        </div>

        {/* Right: Account card + Weather */}
        <div className="w-full xl:w-[320px] flex-shrink-0 flex flex-col gap-6">
          {/* Account summary card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="bg-parchment-50 border border-parchment-300/50 p-6"
          >
            <h3 className="text-[11px] font-sans text-ink-400 mb-5">账号概况</h3>

            <div className="flex items-center gap-4 mb-5">
              {p.avatar ? (
                <img src={p.avatar} alt="头像" className="w-14 h-14 rounded-full object-cover flex-shrink-0" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-ink-900 flex items-center justify-center flex-shrink-0">
                  <span className="text-lg font-display text-bronze font-medium">
                    {(p.nickname || p.username || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[15px] font-sans text-ink-900 font-medium truncate">{p.nickname || p.username}</p>
                <p className="text-[12px] font-sans text-ink-400 truncate">{p.email}</p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-parchment-300/40">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-sans text-ink-400">注册时间</span>
                <span className="text-[12px] font-sans text-ink-600">
                  {p.createdAt ? new Date(p.createdAt).toLocaleDateString('zh-CN') : '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-sans text-ink-400">账号状态</span>
                <span className={`text-[11px] font-sans px-2 py-0.5 ${p.status === 1 ? 'text-green-700 bg-green-50' : 'text-red-600 bg-red-50'}`}>
                  {STATUS_MAP[p.status]}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-sans text-ink-400">角色数量</span>
                <span className="text-[12px] font-sans text-ink-600">{p.roles?.length || 0}</span>
              </div>
            </div>
          </motion.div>

          {/* Weather */}
          <WeatherCard />

          {/* Daily Quote */}
          <DailyQuote />
        </div>
      </div>

      {/* Password Modal */}
      <AnimatePresence>
        {pwdModal && <PasswordModal onClose={() => setPwdModal(false)} />}
      </AnimatePresence>
    </DashboardLayout>
  )
}
