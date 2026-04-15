import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, ArrowLeft } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import InputField from '../components/InputField'
import { authApi } from '../api/auth'

export default function Register() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    email: '',
    code: '',
    username: '',
    password: '',
    confirmPassword: '',
    studentNo: '',
    realName: '',
    gender: '',
    nickname: '',
    className: '',
    enrollmentYear: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [codeSending, setCodeSending] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [globalError, setGlobalError] = useState('')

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

  const validateStep1 = () => {
    const errs = {}
    if (!form.email) errs.email = '请输入邮箱'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = '邮箱格式不正确'
    if (!form.code) errs.code = '请输入验证码'
    if (!form.username) errs.username = '请输入用户名'
    else if (!/^[a-zA-Z][a-zA-Z0-9_]{3,19}$/.test(form.username))
      errs.username = '以字母开头，4-20位，仅含字母、数字和下划线'
    if (!form.password) errs.password = '请输入密码'
    else if (!/^(?=.*[a-zA-Z])(?=.*\d).{8,}$/.test(form.password))
      errs.password = '至少8位，需含字母和数字'
    if (!form.confirmPassword) errs.confirmPassword = '请确认密码'
    else if (form.password !== form.confirmPassword)
      errs.confirmPassword = '两次密码不一致'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const validateStep2 = () => {
    const errs = {}
    if (!form.studentNo) errs.studentNo = '请输入学号'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSendCode = useCallback(async () => {
    if (countdown > 0 || codeSending) return
    if (!form.email) {
      setErrors({ ...errors, email: '请先输入邮箱' })
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setErrors({ ...errors, email: '邮箱格式不正确' })
      return
    }

    setCodeSending(true)
    try {
      const { data: res } = await authApi.sendCode({ email: form.email, type: 1 })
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

  const handleNext = () => {
    if (validateStep1()) setStep(2)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (step === 1) { handleNext(); return }
    if (!validateStep2()) return

    setLoading(true)
    setGlobalError('')

    try {
      const payload = {
        ...form,
        gender: form.gender ? parseInt(form.gender) : null,
        enrollmentYear: form.enrollmentYear ? parseInt(form.enrollmentYear) : null,
      }
      const { data: res } = await authApi.register(payload)
      if (res.code === 200) {
        navigate('/login', { state: { registered: true } })
      } else {
        setGlobalError(res.message || '注册失败')
      }
    } catch (err) {
      setGlobalError(err.response?.data?.message || '注册失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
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

  return (
    <AuthLayout variant="register">
      <div>
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            {step === 2 && (
              <motion.button
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                type="button"
                onClick={() => setStep(1)}
                className="p-1 text-parchment-300/50 hover:text-parchment-100 transition-colors"
              >
                <ArrowLeft size={18} />
              </motion.button>
            )}
            <h2 className="font-display text-[2rem] font-medium text-parchment-100 leading-tight">
              {step === 1 ? '创建账号' : '完善信息'}
            </h2>
          </div>
          {/* Step indicator */}
          <div className="flex items-center gap-2">
            <div className={`h-0.5 w-12 transition-colors duration-500 ${step >= 1 ? 'bg-bronze' : 'bg-white/15'}`} />
            <div className={`h-0.5 w-12 transition-colors duration-500 ${step >= 2 ? 'bg-bronze' : 'bg-white/15'}`} />
            <span className="ml-2 text-[11px] text-parchment-300/40 font-sans tracking-wider">
              {step} / 2
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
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
                label="用户名"
                value={form.username}
                onChange={updateField('username')}
                placeholder="字母开头，4-20位"
                error={errors.username}
                delay={3}
              />
              <InputField
                label="密码"
                type="password"
                value={form.password}
                onChange={updateField('password')}
                placeholder="至少8位，含字母和数字"
                error={errors.password}
                delay={4}
                autoComplete="new-password"
              />
              <InputField
                label="确认密码"
                type="password"
                value={form.confirmPassword}
                onChange={updateField('confirmPassword')}
                placeholder="再次输入密码"
                error={errors.confirmPassword}
                delay={5}
                autoComplete="new-password"
              />
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-5"
            >
              <InputField
                label="学号"
                value={form.studentNo}
                onChange={updateField('studentNo')}
                placeholder="请输入学号"
                error={errors.studentNo}
                delay={1}
              />
              <InputField
                label="真实姓名"
                value={form.realName}
                onChange={updateField('realName')}
                placeholder="选填"
                delay={2}
              />
              <div>
                <label className="block text-[12px] font-sans font-medium text-parchment-300/60 mb-1">
                  性别
                </label>
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.24 }}
                  className="flex gap-6 py-3"
                >
                  {[
                    { value: '1', label: '男' },
                    { value: '2', label: '女' },
                  ].map((opt) => (
                    <label key={opt.value} className="flex items-center gap-2 cursor-pointer group">
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors duration-300
                          ${form.gender === opt.value ? 'border-bronze' : 'border-white/20 group-hover:border-white/40'}`}
                      >
                        {form.gender === opt.value && (
                          <span className="w-2 h-2 rounded-full bg-bronze" />
                        )}
                      </span>
                      <span className="text-[14px] font-sans text-parchment-200">{opt.label}</span>
                      <input
                        type="radio"
                        name="gender"
                        value={opt.value}
                        checked={form.gender === opt.value}
                        onChange={updateField('gender')}
                        className="sr-only"
                      />
                    </label>
                  ))}
                </motion.div>
              </div>
              <InputField
                label="昵称"
                value={form.nickname}
                onChange={updateField('nickname')}
                placeholder="选填"
                delay={4}
              />
              <div className="grid grid-cols-2 gap-4">
                <InputField
                  label="班级"
                  value={form.className}
                  onChange={updateField('className')}
                  placeholder="选填"
                  delay={5}
                />
                <div>
                  <label className="block text-[12px] font-sans font-medium text-parchment-300/60 mb-1">入学年份</label>
                  <motion.select
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.36 }}
                    value={form.enrollmentYear}
                    onChange={updateField('enrollmentYear')}
                    className="auth-input !py-2 w-full"
                  >
                    <option value="">请选择</option>
                    {[1, 2, 3, 4].map(i => {
                      const y = new Date().getFullYear() - i
                      const grades = ['大一', '大二', '大三', '大四']
                      return <option key={y} value={y}>{y}（{grades[i - 1]}）</option>
                    })}
                  </motion.select>
                </div>
              </div>
            </motion.div>
          )}

          {/* Global Error */}
          {globalError && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 text-[13px] text-red-400 font-sans"
            >
              {globalError}
            </motion.div>
          )}

          {/* Submit */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8"
          >
            <button
              type="submit"
              disabled={loading}
              className="auth-btn flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {step === 1 ? '下一步' : loading ? '注册中...' : '完成注册'}
            </button>
          </motion.div>
        </form>

        {/* Login link */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center"
        >
          <span className="text-[13px] text-parchment-300/50 font-sans">已有账号？</span>
          <Link
            to="/login"
            className="ml-1.5 text-[13px] font-sans font-medium text-bronze hover:text-bronze-dark transition-colors duration-300"
          >
            返回登录
          </Link>
        </motion.div>
      </div>
    </AuthLayout>
  )
}
