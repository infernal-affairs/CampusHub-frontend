import { useState, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

const VARIANTS = {
  login: {
    gradient: 'bg-gradient-to-br from-ink-900 via-ink-800 to-ink-700',
    accentVia: 'via-bronze/20',
    lineRotate: 'rotate-12',
    subtitle: '校园活动管理平台',
    accent: '#C4A574',
    rightAccent: '#C4A574',
    circles: [
      { pos: '-top-20 -left-20', size: 'w-80 h-80', border: 'border-bronze/10', opacity: 'opacity-40' },
      { pos: 'top-1/3 -right-16', size: 'w-64 h-64', border: 'border-bronze/8', opacity: 'opacity-30' },
      { pos: '-bottom-32 left-1/4', size: 'w-96 h-96', border: 'border-parchment-200/5', opacity: 'opacity-25' },
    ],
    motes: [
      { x: 12, y: 15, r: 3 }, { x: 28, y: 8, r: 2.5 }, { x: 45, y: 22, r: 2 },
      { x: 65, y: 12, r: 3 }, { x: 82, y: 20, r: 2.5 }, { x: 18, y: 38, r: 2 },
      { x: 72, y: 35, r: 2.5 }, { x: 38, y: 45, r: 3 }, { x: 55, y: 40, r: 2 },
      { x: 88, y: 42, r: 2 }, { x: 8, y: 55, r: 3 }, { x: 32, y: 62, r: 2.5 },
      { x: 50, y: 58, r: 2 }, { x: 75, y: 55, r: 3 }, { x: 92, y: 65, r: 2 },
      { x: 22, y: 75, r: 2.5 }, { x: 60, y: 72, r: 3 }, { x: 42, y: 82, r: 2 },
      { x: 80, y: 78, r: 2.5 }, { x: 15, y: 88, r: 2 }, { x: 68, y: 88, r: 3 },
      { x: 95, y: 50, r: 2 }, { x: 5, y: 30, r: 2.5 }, { x: 48, y: 5, r: 2 },
    ],
    rightMotes: [
      { x: 8, y: 10, r: 2.5 }, { x: 92, y: 5, r: 2 }, { x: 25, y: 18, r: 2 },
      { x: 78, y: 15, r: 2.5 }, { x: 50, y: 8, r: 2 }, { x: 15, y: 32, r: 2.5 },
      { x: 88, y: 28, r: 2 }, { x: 5, y: 52, r: 2 }, { x: 95, y: 48, r: 2.5 },
      { x: 12, y: 70, r: 2 }, { x: 90, y: 68, r: 2.5 }, { x: 30, y: 85, r: 2 },
      { x: 72, y: 82, r: 2.5 }, { x: 50, y: 92, r: 2 }, { x: 85, y: 90, r: 2 },
      { x: 18, y: 90, r: 2.5 }, { x: 60, y: 25, r: 2 }, { x: 40, y: 72, r: 2 },
    ],
  },
  register: {
    gradient: 'bg-gradient-to-bl from-[#1a2332] via-[#1e2d3d] to-ink-800',
    accentVia: 'via-[#5a9ab5]/20',
    lineRotate: '-rotate-12',
    subtitle: '加入校园社区',
    accent: '#5a9ab5',
    rightAccent: '#5a9ab5',
    circles: [
      { pos: '-top-16 -right-24', size: 'w-72 h-72', border: 'border-[#5a9ab5]/10', opacity: 'opacity-35' },
      { pos: 'top-1/2 -left-20', size: 'w-60 h-60', border: 'border-[#5a9ab5]/8', opacity: 'opacity-25' },
      { pos: '-bottom-24 right-1/4', size: 'w-80 h-80', border: 'border-parchment-200/5', opacity: 'opacity-20' },
    ],
    motes: [
      { x: 15, y: 10, r: 3 }, { x: 35, y: 18, r: 2 }, { x: 58, y: 8, r: 2.5 },
      { x: 78, y: 22, r: 3 }, { x: 25, y: 32, r: 2 }, { x: 48, y: 35, r: 2.5 },
      { x: 85, y: 38, r: 2 }, { x: 10, y: 48, r: 3 }, { x: 40, y: 52, r: 2.5 },
      { x: 68, y: 45, r: 2 }, { x: 90, y: 55, r: 3 }, { x: 20, y: 65, r: 2 },
      { x: 55, y: 68, r: 2.5 }, { x: 75, y: 62, r: 3 }, { x: 30, y: 78, r: 2 },
      { x: 62, y: 82, r: 2.5 }, { x: 45, y: 90, r: 3 }, { x: 82, y: 85, r: 2 },
      { x: 8, y: 72, r: 2.5 }, { x: 92, y: 28, r: 2 },
    ],
    rightMotes: [
      { x: 10, y: 8, r: 2 }, { x: 88, y: 12, r: 2.5 }, { x: 35, y: 15, r: 2 },
      { x: 70, y: 20, r: 2 }, { x: 5, y: 38, r: 2.5 }, { x: 92, y: 35, r: 2 },
      { x: 15, y: 58, r: 2 }, { x: 85, y: 55, r: 2.5 }, { x: 8, y: 75, r: 2 },
      { x: 90, y: 72, r: 2.5 }, { x: 25, y: 88, r: 2 }, { x: 75, y: 85, r: 2 },
      { x: 50, y: 5, r: 2 }, { x: 55, y: 92, r: 2.5 }, { x: 42, y: 65, r: 2 },
    ],
  },
  forgot: {
    gradient: 'bg-gradient-to-tr from-[#2a2025] via-[#252030] to-ink-800',
    accentVia: 'via-[#b08a94]/20',
    lineRotate: 'rotate-6',
    subtitle: '找回您的账户',
    accent: '#b08a94',
    rightAccent: '#b08a94',
    circles: [
      { pos: '-top-24 left-1/3', size: 'w-72 h-72', border: 'border-[#b08a94]/10', opacity: 'opacity-35' },
      { pos: 'top-2/3 -right-20', size: 'w-56 h-56', border: 'border-[#b08a94]/8', opacity: 'opacity-25' },
      { pos: '-bottom-20 -left-16', size: 'w-80 h-80', border: 'border-parchment-200/5', opacity: 'opacity-20' },
    ],
    motes: [
      { x: 18, y: 12, r: 2.5 }, { x: 42, y: 8, r: 3 }, { x: 70, y: 15, r: 2 },
      { x: 88, y: 25, r: 2.5 }, { x: 12, y: 35, r: 3 }, { x: 55, y: 30, r: 2 },
      { x: 35, y: 48, r: 2.5 }, { x: 78, y: 42, r: 3 }, { x: 22, y: 58, r: 2 },
      { x: 62, y: 55, r: 2.5 }, { x: 90, y: 60, r: 2 }, { x: 8, y: 70, r: 3 },
      { x: 45, y: 72, r: 2 }, { x: 72, y: 68, r: 2.5 }, { x: 30, y: 82, r: 3 },
      { x: 58, y: 85, r: 2 }, { x: 85, y: 78, r: 2.5 }, { x: 15, y: 90, r: 2 },
      { x: 50, y: 18, r: 2.5 }, { x: 5, y: 50, r: 2 },
    ],
    rightMotes: [
      { x: 12, y: 6, r: 2.5 }, { x: 85, y: 10, r: 2 }, { x: 40, y: 12, r: 2 },
      { x: 68, y: 18, r: 2.5 }, { x: 8, y: 42, r: 2 }, { x: 92, y: 38, r: 2.5 },
      { x: 20, y: 62, r: 2 }, { x: 88, y: 58, r: 2 }, { x: 10, y: 80, r: 2.5 },
      { x: 82, y: 78, r: 2 }, { x: 35, y: 90, r: 2 }, { x: 65, y: 88, r: 2.5 },
      { x: 50, y: 8, r: 2 }, { x: 48, y: 75, r: 2 },
    ],
  },
}

// Render reactive motes for a given container ref
function renderMotes(motes, containerRef, mouse, accentColor, keyPrefix, isDark) {
  return motes.map((m, i) => {
    const el = containerRef.current
    const w = el?.offsetWidth || 600
    const h = el?.offsetHeight || 800
    const rect = el?.getBoundingClientRect()
    const ox = (rect?.left || 0) + w * m.x / 100
    const oy = (rect?.top || 0) + h * m.y / 100
    const dx = mouse.x - ox
    const dy = mouse.y - oy
    const dist = Math.sqrt(dx * dx + dy * dy)
    const proximity = Math.max(0, 1 - dist / 280)
    const baseOp = isDark ? 0.05 : 0.04
    const maxOp = isDark ? 0.65 : 0.45
    const opacity = baseOp + proximity * maxOp
    const scale = 1 + proximity * 1.8
    const glow = proximity > 0.2

    return (
      <div
        key={`${keyPrefix}-${i}`}
        style={{
          position: 'absolute',
          left: `${m.x}%`,
          top: `${m.y}%`,
          width: m.r * 2,
          height: m.r * 2,
          borderRadius: '50%',
          backgroundColor: accentColor,
          opacity,
          transform: `scale(${scale})`,
          transition: 'opacity 0.5s ease-out, transform 0.5s ease-out, box-shadow 0.5s ease-out',
          boxShadow: glow ? `0 0 ${6 + proximity * 14}px ${accentColor}` : 'none',
          pointerEvents: 'none',
        }}
      />
    )
  })
}

export default function AuthLayout({ children, variant = 'login' }) {
  const v = VARIANTS[variant] || VARIANTS.login
  const panelRef = useRef(null)
  const rightRef = useRef(null)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })

  const handleMouseMove = useCallback((e) => {
    setMouse({ x: e.clientX, y: e.clientY })
  }, [])

  return (
    <div className="min-h-screen flex" onMouseMove={handleMouseMove}>
      {/* Left: Atmospheric Visual */}
      <div
        ref={panelRef}
        className="hidden lg:block lg:w-[45%] relative overflow-hidden bg-ink-900"
      >
        {/* Gradient overlay */}
        <div className={`absolute inset-0 ${v.gradient}`} />

        {/* Decorative circles */}
        {v.circles.map((c, i) => (
          <div key={i} className={`absolute ${c.pos} ${c.size} rounded-full border ${c.border} ${c.opacity}`} />
        ))}

        {/* Diagonal line accent */}
        <div className={`absolute top-0 right-0 w-px h-full bg-gradient-to-b from-transparent ${v.accentVia} to-transparent transform ${v.lineRotate} origin-top-right`} />

        {/* Reactive motes – dark panel */}
        {renderMotes(v.motes, panelRef, mouse, v.accent, 'lm', true)}

        {/* Brand text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-center"
          >
            <Link to="/login">
              <h1 className="font-display text-5xl font-medium text-parchment-100 tracking-tight">
                Campus<span className="text-bronze">Hub</span>
              </h1>
            </Link>
            <div className="mt-4 mx-auto w-12 h-px bg-bronze/40" />
            <p className="mt-4 font-body text-sm text-parchment-300/60 tracking-widest uppercase">
              {v.subtitle}
            </p>
          </motion.div>
        </div>
      </div>

      {/* Right: Form Area */}
      <div ref={rightRef} className="flex-1 relative overflow-hidden flex items-center justify-center px-6 py-12 bg-parchment-100">
        {/* Reactive motes – light panel */}
        {renderMotes(v.rightMotes, rightRef, mouse, v.rightAccent, 'rm', false)}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="w-full max-w-[400px] relative z-10"
        >
          {/* Mobile brand */}
          <div className="lg:hidden mb-12 text-center">
            <Link to="/login">
              <h1 className="font-display text-3xl font-medium text-ink-900">
                Campus<span className="text-bronze">Hub</span>
              </h1>
            </Link>
            <div className="mt-2 mx-auto w-8 h-px bg-bronze/40" />
          </div>

          {children}
        </motion.div>
      </div>
    </div>
  )
}
