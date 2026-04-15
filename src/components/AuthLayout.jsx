import { useState, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

const VARIANTS = {
  login: {
    gradient: 'from-[#1a1612] via-[#1e1a16] to-[#25201a]',
    subtitle: '校园活动管理平台',
    accent: '#C4A574',
    circles: [
      { pos: '-top-32 -left-32', size: 'w-[500px] h-[500px]', color: 'rgba(196,165,116,0.04)' },
      { pos: 'top-1/4 right-[10%]', size: 'w-[350px] h-[350px]', color: 'rgba(196,165,116,0.03)' },
      { pos: '-bottom-40 left-[30%]', size: 'w-[600px] h-[600px]', color: 'rgba(196,165,116,0.025)' },
      { pos: 'top-[60%] -right-20', size: 'w-[300px] h-[300px]', color: 'rgba(196,165,116,0.035)' },
    ],
  },
  register: {
    gradient: 'from-[#141c24] via-[#182028] to-[#1a2530]',
    subtitle: '加入校园社区',
    accent: '#5a9ab5',
    circles: [
      { pos: '-top-24 -right-32', size: 'w-[450px] h-[450px]', color: 'rgba(90,154,181,0.04)' },
      { pos: 'top-1/2 -left-24', size: 'w-[380px] h-[380px]', color: 'rgba(90,154,181,0.03)' },
      { pos: '-bottom-32 right-[20%]', size: 'w-[500px] h-[500px]', color: 'rgba(90,154,181,0.025)' },
    ],
  },
  forgot: {
    gradient: 'from-[#1e181c] via-[#221c20] to-[#281e24]',
    subtitle: '找回您的账户',
    accent: '#b08a94',
    circles: [
      { pos: '-top-28 left-[20%]', size: 'w-[420px] h-[420px]', color: 'rgba(176,138,148,0.04)' },
      { pos: 'top-[55%] -right-24', size: 'w-[360px] h-[360px]', color: 'rgba(176,138,148,0.03)' },
      { pos: '-bottom-24 -left-20', size: 'w-[480px] h-[480px]', color: 'rgba(176,138,148,0.025)' },
    ],
  },
}

// Spread motes across entire page
const MOTES = [
  { x: 5, y: 8, r: 3 }, { x: 15, y: 4, r: 2.5 }, { x: 25, y: 12, r: 3.5 },
  { x: 8, y: 22, r: 2 }, { x: 18, y: 30, r: 3 }, { x: 3, y: 42, r: 2.5 },
  { x: 12, y: 50, r: 3 }, { x: 22, y: 55, r: 2 }, { x: 6, y: 65, r: 3.5 },
  { x: 16, y: 72, r: 2.5 }, { x: 28, y: 78, r: 3 }, { x: 10, y: 85, r: 2 },
  { x: 20, y: 92, r: 3 }, { x: 35, y: 6, r: 2.5 }, { x: 42, y: 15, r: 3 },
  { x: 38, y: 28, r: 2 }, { x: 45, y: 38, r: 3.5 }, { x: 32, y: 45, r: 2.5 },
  { x: 48, y: 55, r: 3 }, { x: 35, y: 65, r: 2 }, { x: 42, y: 75, r: 3 },
  { x: 38, y: 88, r: 2.5 }, { x: 55, y: 5, r: 3 }, { x: 62, y: 12, r: 2.5 },
  { x: 58, y: 25, r: 3.5 }, { x: 65, y: 35, r: 2 }, { x: 52, y: 42, r: 3 },
  { x: 68, y: 52, r: 2.5 }, { x: 55, y: 62, r: 3 }, { x: 62, y: 72, r: 2 },
  { x: 58, y: 82, r: 3.5 }, { x: 65, y: 90, r: 2.5 }, { x: 75, y: 8, r: 3 },
  { x: 82, y: 18, r: 2.5 }, { x: 78, y: 30, r: 3 }, { x: 72, y: 42, r: 2 },
  { x: 85, y: 48, r: 3.5 }, { x: 78, y: 58, r: 2.5 }, { x: 88, y: 65, r: 3 },
  { x: 75, y: 75, r: 2 }, { x: 82, y: 85, r: 3 }, { x: 92, y: 15, r: 2.5 },
  { x: 95, y: 35, r: 3 }, { x: 90, y: 55, r: 2 }, { x: 95, y: 75, r: 3 },
  { x: 92, y: 92, r: 2.5 },
]

function renderMotes(containerRef, mouse, accentColor) {
  return MOTES.map((m, i) => {
    const el = containerRef.current
    const w = el?.offsetWidth || 1200
    const h = el?.offsetHeight || 800
    const rect = el?.getBoundingClientRect()
    const ox = (rect?.left || 0) + w * m.x / 100
    const oy = (rect?.top || 0) + h * m.y / 100
    const dx = mouse.x - ox
    const dy = mouse.y - oy
    const dist = Math.sqrt(dx * dx + dy * dy)
    const proximity = Math.max(0, 1 - dist / 320)
    const opacity = 0.06 + proximity * 0.75
    const scale = 1 + proximity * 2.2
    const glow = proximity > 0.15

    return (
      <div
        key={`mote-${i}`}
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
          transition: 'opacity 0.4s ease-out, transform 0.4s ease-out, box-shadow 0.4s ease-out',
          boxShadow: glow ? `0 0 ${8 + proximity * 20}px ${accentColor}` : 'none',
          pointerEvents: 'none',
        }}
      />
    )
  })
}

export default function AuthLayout({ children, variant = 'login' }) {
  const v = VARIANTS[variant] || VARIANTS.login
  const pageRef = useRef(null)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })

  const handleMouseMove = useCallback((e) => {
    setMouse({ x: e.clientX, y: e.clientY })
  }, [])

  return (
    <div
      ref={pageRef}
      className={`min-h-screen relative overflow-hidden bg-gradient-to-br ${v.gradient}`}
      onMouseMove={handleMouseMove}
    >
      {/* Ambient circles */}
      {v.circles.map((c, i) => (
        <div
          key={i}
          className={`absolute ${c.pos} ${c.size} rounded-full`}
          style={{ background: `radial-gradient(circle, ${c.color} 0%, transparent 70%)` }}
        />
      ))}

      {/* Subtle grid lines */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(${v.accent}22 1px, transparent 1px), linear-gradient(90deg, ${v.accent}22 1px, transparent 1px)`,
          backgroundSize: '80px 80px',
        }}
      />

      {/* Reactive motes – full page */}
      {renderMotes(pageRef, mouse, v.accent)}

      {/* Content layer */}
      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-8 lg:justify-between lg:px-0">

        {/* Left: Brand area */}
        <div className="hidden lg:flex lg:w-[45%] items-center justify-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-center"
          >
            <Link to="/login">
              <h1 className="font-display text-6xl font-medium text-parchment-100/90 tracking-tight">
                Campus<span style={{ color: v.accent }}>Hub</span>
              </h1>
            </Link>
            <div className="mt-5 mx-auto w-16 h-px" style={{ background: `linear-gradient(90deg, transparent, ${v.accent}66, transparent)` }} />
            <p className="mt-5 font-body text-[15px] text-parchment-300/50 tracking-[0.2em]">
              {v.subtitle}
            </p>
          </motion.div>
        </div>

        {/* Right: Form card */}
        <div className="w-full lg:w-[55%] flex items-center justify-center lg:pr-[5%]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="w-full max-w-[440px] relative"
          >
            {/* Shattered fragments along left edge (desktop only) */}
            <div className="hidden lg:block absolute inset-y-0 -left-16 w-20 pointer-events-none" aria-hidden>
              {[
                { y: 3, x: 2, w: 18, h: 7, r: 12, o: 0.55 },
                { y: 8, x: -8, w: 11, h: 12, r: -20, o: 0.35 },
                { y: 14, x: 6, w: 15, h: 5, r: 6, o: 0.6 },
                { y: 19, x: -12, w: 8, h: 9, r: 38, o: 0.2 },
                { y: 24, x: 0, w: 13, h: 8, r: -14, o: 0.5 },
                { y: 30, x: -6, w: 10, h: 13, r: 25, o: 0.3 },
                { y: 36, x: 8, w: 16, h: 5, r: -4, o: 0.6 },
                { y: 42, x: -10, w: 9, h: 7, r: 18, o: 0.22 },
                { y: 48, x: 3, w: 14, h: 10, r: -28, o: 0.48 },
                { y: 54, x: -5, w: 8, h: 6, r: 10, o: 0.38 },
                { y: 59, x: 7, w: 17, h: 6, r: 20, o: 0.55 },
                { y: 65, x: -14, w: 10, h: 11, r: -16, o: 0.18 },
                { y: 70, x: 1, w: 14, h: 7, r: 32, o: 0.42 },
                { y: 76, x: -7, w: 8, h: 10, r: -8, o: 0.32 },
                { y: 82, x: 5, w: 16, h: 5, r: 14, o: 0.55 },
                { y: 88, x: -11, w: 9, h: 8, r: -22, o: 0.22 },
                { y: 94, x: 2, w: 13, h: 6, r: 6, o: 0.48 },
              ].map((f, i) => (
                <motion.div
                  key={`frag-${i}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: f.o, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.3 + i * 0.025 }}
                  style={{
                    position: 'absolute',
                    top: `${f.y}%`,
                    left: `${f.x + 16}px`,
                    width: f.w,
                    height: f.h,
                    transform: `rotate(${f.r}deg)`,
                    background: 'linear-gradient(135deg, rgba(247,245,242,0.14) 0%, rgba(247,245,242,0.06) 100%)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 1,
                  }}
                />
              ))}
            </div>

            {/* Card — soft frosted glass with dissolved left edge */}
            <div className="relative rounded-r-sm px-10 py-12"
              style={{
                background: 'linear-gradient(150deg, rgba(247,245,242,0.13) 0%, rgba(247,245,242,0.07) 50%, rgba(247,245,242,0.10) 100%)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                boxShadow: '0 8px 40px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.06)',
                borderTop: '1px solid rgba(255,255,255,0.08)',
                borderRight: '1px solid rgba(255,255,255,0.08)',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
                borderLeft: 'none',
                maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 1.5%, rgba(0,0,0,0.4) 2.5%, rgba(0,0,0,0.2) 3%, rgba(0,0,0,0.6) 3.8%, rgba(0,0,0,0.35) 4.5%, rgba(0,0,0,0.8) 5.5%, rgba(0,0,0,0.55) 6%, black 8%)',
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 1.5%, rgba(0,0,0,0.4) 2.5%, rgba(0,0,0,0.2) 3%, rgba(0,0,0,0.6) 3.8%, rgba(0,0,0,0.35) 4.5%, rgba(0,0,0,0.8) 5.5%, rgba(0,0,0,0.55) 6%, black 8%)',
              }}
            >
              {/* Subtle accent glow at top */}
              <div className="absolute top-0 right-0 w-[55%] h-px" style={{ background: `linear-gradient(90deg, transparent, ${v.accent}40, transparent)` }} />

              {/* Mobile brand */}
              <div className="lg:hidden mb-10 text-center">
                <Link to="/login">
                  <h1 className="font-display text-3xl font-medium text-parchment-100">
                    Campus<span style={{ color: v.accent }}>Hub</span>
                  </h1>
                </Link>
                <div className="mt-2 mx-auto w-8 h-px" style={{ background: `${v.accent}66` }} />
              </div>

              {children}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
