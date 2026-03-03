import { useMemo, useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'

/*
 * Shapes matching reference style:
 *   bigDome   – large semicircle (like the orange one)
 *   tallRect  – tall rectangle with slight round corners
 *   thinRect  – narrow tall rectangle
 *   roundRect – shorter rounded rectangle (dome top)
 */
const bodyPath = {
  bigDome: (w, h) => {
    return `M 0 ${h} L 0 ${w * 0.5} A ${w * 0.5} ${w * 0.5} 0 0 1 ${w} ${w * 0.5} L ${w} ${h} Z`
  },
  tallRect: (w, h) => {
    const r = w * 0.06
    return `M ${r} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h} L 0 ${h} L 0 ${r} Q 0 0 ${r} 0 Z`
  },
  thinRect: (w, h) => {
    const r = w * 0.08
    return `M ${r} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h} L 0 ${h} L 0 ${r} Q 0 0 ${r} 0 Z`
  },
  roundRect: (w, h) => {
    const r = w / 2
    return `M 0 ${h} L 0 ${r} A ${r} ${r} 0 0 1 ${w} ${r} L ${w} ${h} Z`
  },
}

// Face position relative to shape
const faceConfig = {
  bigDome:   { top: '18%', height: '35%', left: '5%', width: '90%' },
  tallRect:  { top: '15%', height: '30%', left: '5%', width: '90%' },
  thinRect:  { top: '12%', height: '32%', left: '-15%', width: '130%' },
  roundRect: { top: '12%', height: '35%', left: '5%', width: '90%' },
}

// Faces: entire face group shifts with cursor (fo = face offset, eo = eye offset)
const faceTypes = {
  smile: (eo, fo) => (
    <g transform={`translate(${fo.x}, ${fo.y})`}>
      <circle cx={18 + eo.x} cy={20 + eo.y} r={3.5} fill="currentColor" />
      <circle cx={42 + eo.x} cy={20 + eo.y} r={3.5} fill="currentColor" />
      <path d={`M 20 ${30 + fo.mouthOpen * 0.5} Q 30 ${38 + fo.mouthOpen}, 40 ${30 + fo.mouthOpen * 0.5}`}
        fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
  neutral: (eo, fo) => (
    <g transform={`translate(${fo.x}, ${fo.y})`}>
      <circle cx={20 + eo.x} cy={20 + eo.y} r={3} fill="currentColor" />
      <circle cx={40 + eo.x} cy={20 + eo.y} r={3} fill="currentColor" />
      <line x1={22} y1={32} x2={38} y2={32 + fo.mouthOpen * 0.3}
        stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
  dots: (eo, fo) => (
    <g transform={`translate(${fo.x}, ${fo.y})`}>
      <circle cx={20 + eo.x} cy={22 + eo.y} r={3} fill="currentColor" />
      <circle cx={40 + eo.x} cy={22 + eo.y} r={3} fill="currentColor" />
      <path d={`M 26 ${33 + fo.mouthOpen * 0.3} Q 30 ${35 + fo.mouthOpen}, 34 ${33 + fo.mouthOpen * 0.3}`}
        fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round"
        opacity={0.3 + fo.mouthOpen * 0.15} />
    </g>
  ),
  surprised: (eo, fo) => (
    <g transform={`translate(${fo.x}, ${fo.y})`}>
      <circle cx={18 + eo.x} cy={18 + eo.y} r={3.5} fill="currentColor" />
      <circle cx={42 + eo.x} cy={18 + eo.y} r={3.5} fill="currentColor" />
      <ellipse cx={30} cy={33} rx={3 + fo.mouthOpen * 0.5} ry={3 + fo.mouthOpen}
        fill="none" stroke="currentColor" strokeWidth={1.8} />
    </g>
  ),
}

export default function GeometricCreature({
  shape = 'bigDome',
  face = 'smile',
  color = '#E8863A',
  faceColor = '#1a1a1a',
  baseLean = 0,
  mouseX,
  mouseY,
  floatDelay = 0,
  floatDuration = 4,
  style = {},
  zIndex = 0,
}) {
  const ref = useRef(null)
  const [rect, setRect] = useState(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setRect(el.getBoundingClientRect())
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const dynamics = useMemo(() => {
    if (mouseX == null || mouseY == null || !rect)
      return { lean: baseLean, scaleY: 1, eyeOffset: { x: 0, y: 0 }, faceOffset: { x: 0, y: 0, mouthOpen: 0 } }

    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height * 0.4
    const dx = mouseX - cx
    const dy = mouseY - cy
    const dist = Math.sqrt(dx * dx + dy * dy) || 1

    // Gentle lean toward cursor: max ±4°
    const leanAdd = (dx / Math.max(window.innerWidth, 1)) * 4

    // Eye tracking: generous range
    const eyeFactor = Math.min(4, dist * 0.01)

    // Whole face shifts slightly toward cursor
    const faceFactor = Math.min(2, dist * 0.004)

    // Mouth reacts to proximity (opens more when cursor is closer)
    const proximity = Math.max(0, 1 - dist / (window.innerHeight * 0.6))
    const mouthOpen = proximity * 3

    return {
      lean: baseLean + leanAdd,
      scaleY: 1,
      eyeOffset: { x: (dx / dist) * eyeFactor, y: (dy / dist) * eyeFactor * 0.6 },
      faceOffset: { x: (dx / dist) * faceFactor, y: (dy / dist) * faceFactor * 0.4, mouthOpen },
    }
  }, [mouseX, mouseY, rect, baseLean])

  const vw = 100
  const vh = shape === 'bigDome' ? 120 : 160
  const path = bodyPath[shape]?.(vw, vh) || bodyPath.tallRect(vw, vh)
  const fp = faceConfig[shape] || faceConfig.tallRect
  const renderFace = faceTypes[face] || faceTypes.smile

  return (
    <motion.div
      ref={ref}
      className="absolute"
      style={{
        ...style,
        bottom: 0,
        zIndex,
        transformOrigin: 'bottom center',
        transform: `rotate(${dynamics.lean}deg) scaleY(${dynamics.scaleY})`,
        transition: 'transform 0.6s cubic-bezier(0.25, 0.1, 0.25, 1)',
      }}
      animate={{ y: [0, -4, 0] }}
      transition={{
        duration: floatDuration,
        repeat: Infinity,
        ease: 'easeInOut',
        delay: floatDelay,
      }}
    >
      {/* Body */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0 }}
      >
        <path d={path} fill={color} />
      </svg>

      {/* Face - aspect ratio preserved so dots stay round */}
      <svg
        style={{
          position: 'absolute',
          top: fp.top,
          left: fp.left,
          width: fp.width,
          height: fp.height,
          color: faceColor,
          transform: `scaleY(${1 / dynamics.scaleY})`,
          transformOrigin: 'center center',
        }}
        viewBox="0 0 60 44"
        preserveAspectRatio="xMidYMid meet"
      >
        {renderFace(dynamics.eyeOffset, dynamics.faceOffset)}
      </svg>
    </motion.div>
  )
}
