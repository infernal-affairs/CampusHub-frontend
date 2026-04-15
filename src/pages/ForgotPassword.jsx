import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, ArrowLeft, CheckCircle } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import InputField from '../components/InputField'
import { authApi } from '../api/auth'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: '',
    code: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [codeSending, setCodeSending] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [globalError, setGlobalError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (countdown <= 0) return
    const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
    return () => clearTimeout(timer)
  }, [countdown])

  const updateField = (field) => (e) => {
    setForm({ ...form, [field]: e.target.value })
    setErrors({ ...errors, [field]: '' })
    setGlobalError('')
  }

  const handleSendCode = useCallback(async () => {
    if (countdown > 0 || codeSending) return
    if (!form.email) {
      setErrors({ ...errors, email: '请先输入邮箱' })
      return
    }

    setCodeSending(true)
    try {
      const { data: res } = await authApi.sendCode({ email: form.email, type: 2 })
      if (res.code === 200) {
        setCountdown(300)
      } else {
        setGlobalError(res.message || '发送失败')
      }
    } catch (err) {
      setGlobalError(err.response?.data?.message || '发送失败，请稍后重试')
    } finally {
      setCodeSending(false)
    }
  }, [form.email, countdown, codeSending, errors])

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.email) errs.email = '请输入邮箱'
    if (!form.code) errs.code = '请输入验证码'
    if (!form.newPassword) errs.newPassword = '请输入新密码'
    else if (!/^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(form.newPassword))
      errs.newPassword = '至少8位，需含字母和数字'
    if (!form.confirmPassword) errs.confirmPassword = '请确认密码'
    else if (form.newPassword !== form.confirmPassword)
      errs.confirmPassword = '两次密码不一致'

    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    setLoading(true)
    setGlobalError('')

    try {
      const { data: res } = await authApi.forgotPassword(form)
      if (res.code === 200) {
        setSuccess(true)
      } else {
        setGlobalError(res.message || '重置失败')
      }
    } catch (err) {
      setGlobalError(err.response?.data?.message || '重置失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const CodeButton = (
    <button
      type="button"
      onClick={handleSendCode}
      disabled={countdown > 0 || codeSending}
      className="text-[12px] font-sans font-medium tracking-wide
                 text-bronze hover:text-bronze-dark disabled:text-parchment-300/30
                 transition-colors duration-300 whitespace-nowrap px-1 py-2"
    >
      {codeSending ? '发送中...' : countdown > 0 ? formatCountdown(countdown) : '获取验证码'}
    </button>
  )

  if (success) {
    return (
      <AuthLayout variant="forgot">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center py-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full border border-bronze/30 mb-6">
            <CheckCircle size={28} className="text-bronze" />
          </div>
          <h2 className="font-display text-[1.8rem] font-medium text-parchment-100 mb-2">
            密码已重置
          </h2>
          <p className="font-sans text-[14px] text-parchment-300/50 mb-8">
            请使用新密码登录您的账号
          </p>
          <Link
            to="/login"
            className="auth-btn inline-block text-center px-12"
          >
            返回登录
          </Link>
        </motion.div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout variant="forgot">
      <div>
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] text-parchment-300/50 hover:text-parchment-100 font-sans transition-colors mb-6"
          >
            <ArrowLeft size={14} />
            返回登录
          </Link>
          <h2 className="font-display text-[2rem] font-medium text-parchment-100 leading-tight">
            重置密码
          </h2>
          <p className="mt-2 font-sans text-[14px] text-parchment-300/50">
            输入注册邮箱，获取验证码以重置密码
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <InputField
            label="邮箱"
            type="email"
            value={form.email}
            onChange={updateField('email')}
            placeholder="请输入邮箱地址"
            error={errors.email}
            delay={1}
          />
          <InputField
            label="验证码"
            value={form.code}
            onChange={updateField('code')}
            placeholder="请输入6位验证码"
            error={errors.code}
            delay={2}
            suffix={CodeButton}
            maxLength={6}
          />
          <InputField
            label="新密码"
            type="password"
            value={form.newPassword}
            onChange={updateField('newPassword')}
            placeholder="至少8位，含字母和数字"
            error={errors.newPassword}
            delay={3}
            autoComplete="new-password"
          />
          <InputField
            label="确认新密码"
            type="password"
            value={form.confirmPassword}
            onChange={updateField('confirmPassword')}
            placeholder="再次输入新密码"
            error={errors.confirmPassword}
            delay={4}
            autoComplete="new-password"
          />

          {globalError && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[13px] text-red-400 font-sans"
            >
              {globalError}
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="pt-2"
          >
            <button
              type="submit"
              disabled={loading}
              className="auth-btn flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? '重置中...' : '重置密码'}
            </button>
          </motion.div>
        </form>
      </div>
    </AuthLayout>
  )
}
