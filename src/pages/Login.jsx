import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, CalendarCheck, Users, Bell, Shield } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import InputField from '../components/InputField'
import { authApi } from '../api/auth'
import { storage } from '../utils/storage'

const FEATURES = [
  { icon: CalendarCheck, label: '活动管理', desc: '发布、报名、签到一站式管理' },
  { icon: Users, label: '社交互动', desc: '好友私信与活动问答' },
  { icon: Bell, label: '智能提醒', desc: '活动通知与公告推送' },
  { icon: Shield, label: '多角色支持', desc: '学生、组织者、管理员' },
]

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ account: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const updateField = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.account || !form.password) {
      setError('请填写账号和密码')
      return
    }

    setLoading(true)
    setError('')

    try {
      const { data: res } = await authApi.login(form)
      if (res.code === 200) {
        storage.setToken(res.data.accessToken)
        storage.setRefreshToken(res.data.refreshToken)
        storage.setUser({
          userId: res.data.userId,
          username: res.data.username,
          nickname: res.data.nickname,
          roles: res.data.roles,
        })
        const roles = res.data.roles || []
        navigate(roles.includes('ADMIN') ? '/dashboard/admin-home' : '/dashboard/home')
      } else {
        setError(res.message || '登录失败')
      }
    } catch (err) {
      const msg = err.response?.data?.message || '网络错误，请稍后重试'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout variant="login">
      <div>
        {/* Heading */}
        <div className="mb-10">
          <h2 className="font-display text-[2rem] font-medium text-parchment-100 leading-tight">
            欢迎回来
          </h2>
          <p className="mt-2 font-sans text-[14px] text-parchment-300/50">
            登录以继续使用 CampusHub
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <InputField
            label="账号"
            value={form.account}
            onChange={updateField('account')}
            placeholder="用户名 / 学号 / 邮箱"
            delay={1}
            autoComplete="username"
          />

          <InputField
            label="密码"
            type="password"
            value={form.password}
            onChange={updateField('password')}
            placeholder="请输入密码"
            delay={2}
            autoComplete="current-password"
          />

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[13px] text-red-400 font-sans"
            >
              {error}
            </motion.div>
          )}

          {/* Forgot Password Link */}
          <div className="flex justify-end">
            <Link to="/forgot-password" className="auth-link">
              忘记密码？
            </Link>
          </div>

          {/* Submit Button */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            <button
              type="submit"
              disabled={loading}
              className="auth-btn flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? '正在登录...' : '登 录'}
            </button>
          </motion.div>
        </form>

        {/* Divider */}
        <div className="mt-10 flex items-center gap-4">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[11px] text-parchment-300/40 font-sans tracking-wider">或</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Register Link */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 text-center"
        >
          <span className="text-[13px] text-parchment-300/50 font-sans">
            还没有账号？
          </span>
          <Link
            to="/register"
            className="ml-1.5 text-[13px] font-sans font-medium text-bronze hover:text-bronze-dark transition-colors duration-300"
          >
            立即注册
          </Link>
        </motion.div>

        {/* Feature highlights */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="mt-12 pt-8 border-t border-white/10"
        >
          <div className="grid grid-cols-2 gap-4">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + i * 0.08 }}
                className="flex items-start gap-2.5 p-2.5 rounded-sm hover:bg-white/5 transition-colors duration-300"
              >
                <div className="mt-0.5 w-7 h-7 rounded flex items-center justify-center bg-bronze/10 flex-shrink-0">
                  <f.icon size={14} className="text-bronze" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-sans font-medium text-parchment-200">{f.label}</p>
                  <p className="text-[11px] font-sans text-parchment-300/40 leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </AuthLayout>
  )
}
