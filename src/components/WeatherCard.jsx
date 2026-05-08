import { useState, useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Wind, Droplets, Eye, Thermometer, MapPin, Search } from 'lucide-react'
import CHINA_CITIES from '../data/chinaCities'

// Open-Meteo WMO Weather Code mapping
const WEATHER_INFO = {
  0: { label: '晴', type: 'clear' },
  1: { label: '大部晴朗', type: 'clear' },
  2: { label: '局部多云', type: 'cloudy' },
  3: { label: '多云', type: 'overcast' },
  45: { label: '雾', type: 'fog' },
  48: { label: '雾凇', type: 'fog' },
  51: { label: '小毛毛雨', type: 'drizzle' },
  53: { label: '毛毛雨', type: 'drizzle' },
  55: { label: '大毛毛雨', type: 'drizzle' },
  61: { label: '小雨', type: 'rain' },
  63: { label: '中雨', type: 'rain' },
  65: { label: '大雨', type: 'rain' },
  71: { label: '小雪', type: 'snow' },
  73: { label: '中雪', type: 'snow' },
  75: { label: '大雪', type: 'snow' },
  80: { label: '阵雨', type: 'rain' },
  81: { label: '中阵雨', type: 'rain' },
  82: { label: '大阵雨', type: 'rain' },
  95: { label: '雷暴', type: 'storm' },
  96: { label: '雷暴+冰雹', type: 'storm' },
  99: { label: '强雷暴', type: 'storm' },
}

function getWeatherInfo(code) {
  return WEATHER_INFO[code] || { label: '未知', type: 'clear' }
}

// Wind direction from degrees
function windDir(deg) {
  const dirs = ['北', '东北', '东', '东南', '南', '西南', '西', '西北']
  return dirs[Math.round(deg / 45) % 8]
}

// ========== Dramatic weather effects ==========

function SunEffect() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Large sun orb */}
      <motion.div
        className="absolute -top-6 -right-6 w-32 h-32 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(251,191,36,0.35) 0%, rgba(251,191,36,0.15) 35%, rgba(196,169,125,0.05) 60%, transparent 80%)',
          boxShadow: '0 0 60px 20px rgba(251,191,36,0.12)',
        }}
        animate={{ scale: [1, 1.12, 1], opacity: [0.8, 1, 0.8] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Sun rays */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute origin-top-right"
          style={{
            top: 0,
            right: 10,
            width: '200%',
            height: '2.5px',
            background: `linear-gradient(90deg, transparent 0%, rgba(251,191,36,${0.08 + i * 0.03}) 30%, rgba(251,191,36,${0.15 + i * 0.02}) 50%, transparent 85%)`,
            transform: `rotate(${i * 22.5}deg)`,
          }}
          animate={{ opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 3 + i * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
        />
      ))}
      {/* Warm gradient wash */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.06) 0%, transparent 50%)' }} />
    </div>
  )
}

function RainEffect() {
  const drops = useMemo(() =>
    [...Array(35)].map(() => ({
      x: Math.random() * 110 - 5,
      delay: Math.random() * 2,
      duration: 0.5 + Math.random() * 0.5,
      width: 1.5 + Math.random() * 1,
      height: 18 + Math.random() * 28,
      opacity: 0.15 + Math.random() * 0.35,
    })), []
  )
  const splashes = useMemo(() =>
    [...Array(8)].map(() => ({
      x: 10 + Math.random() * 80,
      delay: Math.random() * 2.5,
      duration: 0.6 + Math.random() * 0.4,
    })), []
  )

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Dark overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-ink-900/10 via-ink-900/5 to-ink-900/15" />
      {/* Rain streaks */}
      {drops.map((d, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: `${d.x}%`,
            width: d.width,
            height: d.height,
            borderRadius: d.width,
            background: `linear-gradient(to bottom, transparent, rgba(148,163,184,${d.opacity}))`,
            filter: 'blur(0.3px)',
          }}
          animate={{ top: ['-12%', '108%'] }}
          transition={{ duration: d.duration, repeat: Infinity, ease: 'linear', delay: d.delay }}
        />
      ))}
      {/* Splash rings at bottom */}
      {splashes.map((s, i) => (
        <motion.div
          key={`splash-${i}`}
          className="absolute bottom-2 rounded-full border border-slate-400/20"
          style={{ left: `${s.x}%` }}
          animate={{
            width: [0, 8, 14],
            height: [0, 3, 5],
            opacity: [0.5, 0.3, 0],
          }}
          transition={{ duration: s.duration, repeat: Infinity, delay: s.delay }}
        />
      ))}
    </div>
  )
}

function CloudEffect() {
  const clouds = useMemo(() => [
    { x: -10, y: 5, w: 140, h: 50, opacity: 0.15, dur: 25, delay: 0, blur: 6 },
    { x: 20, y: 20, w: 100, h: 40, opacity: 0.12, dur: 20, delay: 3, blur: 8 },
    { x: -30, y: 40, w: 160, h: 55, opacity: 0.1, dur: 30, delay: 6, blur: 10 },
    { x: 50, y: 60, w: 120, h: 45, opacity: 0.08, dur: 22, delay: 2, blur: 7 },
    { x: -20, y: 75, w: 130, h: 35, opacity: 0.06, dur: 28, delay: 8, blur: 12 },
  ], [])

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-gradient-to-b from-stone-300/8 to-stone-400/5" />
      {clouds.map((c, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            top: `${c.y}%`,
            width: c.w,
            height: c.h,
            background: `radial-gradient(ellipse, rgba(156,163,175,${c.opacity}) 0%, rgba(156,163,175,${c.opacity * 0.4}) 50%, transparent 75%)`,
            filter: `blur(${c.blur}px)`,
          }}
          animate={{ left: [`${c.x}%`, `${c.x + 60}%`] }}
          transition={{ duration: c.dur, repeat: Infinity, repeatType: 'reverse', ease: 'linear', delay: c.delay }}
        />
      ))}
    </div>
  )
}

function SnowEffect() {
  const flakes = useMemo(() =>
    [...Array(25)].map(() => ({
      x: Math.random() * 100,
      delay: Math.random() * 6,
      duration: 3 + Math.random() * 4,
      size: 3 + Math.random() * 5,
      drift: -20 + Math.random() * 40,
      opacity: 0.25 + Math.random() * 0.45,
    })), []
  )

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-200/10 to-white/5" />
      {flakes.map((f, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${f.x}%`,
            width: f.size,
            height: f.size,
            background: `radial-gradient(circle, rgba(255,255,255,${f.opacity}) 30%, rgba(203,213,225,${f.opacity * 0.5}) 100%)`,
            boxShadow: `0 0 ${f.size}px rgba(255,255,255,${f.opacity * 0.3})`,
          }}
          animate={{
            top: ['-6%', '106%'],
            x: [0, f.drift, -f.drift * 0.5, 0],
            rotate: [0, 360],
          }}
          transition={{ duration: f.duration, repeat: Infinity, ease: 'linear', delay: f.delay }}
        />
      ))}
    </div>
  )
}

function FogEffect() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-[150%]"
          style={{
            top: `${10 + i * 18}%`,
            height: '35%',
            left: '-25%',
            background: `linear-gradient(to right, transparent 5%, rgba(214,211,209,${0.12 + i * 0.04}) 25%, rgba(214,211,209,${0.18 + i * 0.04}) 50%, rgba(214,211,209,${0.12 + i * 0.04}) 75%, transparent 95%)`,
            filter: `blur(${14 + i * 3}px)`,
          }}
          animate={{ x: ['-8%', '8%', '-8%'] }}
          transition={{ duration: 8 + i * 3, repeat: Infinity, ease: 'easeInOut', delay: i * 1.5 }}
        />
      ))}
    </div>
  )
}

function StormEffect() {
  const drops = useMemo(() =>
    [...Array(40)].map(() => ({
      x: Math.random() * 120 - 10,
      delay: Math.random() * 1.5,
      duration: 0.35 + Math.random() * 0.3,
      width: 1.5 + Math.random() * 1.5,
      height: 25 + Math.random() * 35,
      opacity: 0.2 + Math.random() * 0.4,
      skew: -8 + Math.random() * 4,
    })), []
  )

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-800/15 via-slate-700/8 to-slate-900/20" />
      {/* Lightning flash */}
      <motion.div
        className="absolute inset-0 bg-white/5"
        animate={{ opacity: [0, 0, 0, 0.3, 0, 0.15, 0, 0, 0, 0, 0, 0, 0, 0, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      />
      {/* Heavy slanted rain */}
      {drops.map((d, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: `${d.x}%`,
            width: d.width,
            height: d.height,
            background: `linear-gradient(to bottom, transparent, rgba(148,163,184,${d.opacity}))`,
            transform: `skewX(${d.skew}deg)`,
            filter: 'blur(0.4px)',
          }}
          animate={{ top: ['-15%', '115%'] }}
          transition={{ duration: d.duration, repeat: Infinity, ease: 'linear', delay: d.delay }}
        />
      ))}
    </div>
  )
}

function WeatherEffect({ type }) {
  switch (type) {
    case 'clear': return <SunEffect />
    case 'cloudy':
    case 'overcast': return <CloudEffect />
    case 'drizzle':
    case 'rain': return <RainEffect />
    case 'storm': return <StormEffect />
    case 'snow': return <SnowEffect />
    case 'fog': return <FogEffect />
    default: return <SunEffect />
  }
}

// BG color per weather type
function weatherBg(type, isNight) {
  if (isNight) return 'bg-ink-900'
  switch (type) {
    case 'clear': return 'bg-amber-50/80'
    case 'cloudy':
    case 'overcast': return 'bg-stone-100'
    case 'rain':
    case 'drizzle': return 'bg-slate-100'
    case 'storm': return 'bg-slate-200'
    case 'snow': return 'bg-slate-50'
    case 'fog': return 'bg-stone-100'
    default: return 'bg-parchment-50'
  }
}

// ========== Location + Weather logic ==========

const LOC_CACHE_KEY = 'campushub_weather_city'

function getSavedCity() {
  try {
    const raw = localStorage.getItem(LOC_CACHE_KEY)
    if (!raw) return null
    const city = JSON.parse(raw)
    // 验证缓存有效性：必须有真实城市名（不是坐标字符串）
    if (!city.name || city.name.includes('°') || city.name.match(/^[\d.]+/)) {
      localStorage.removeItem(LOC_CACHE_KEY)
      return null
    }
    return city
  } catch { /* skip */ }
  return null
}

function saveCity(city) {
  try { localStorage.setItem(LOC_CACHE_KEY, JSON.stringify(city)) } catch { /* skip */ }
}

// 本地搜索城市（从内置数据库，100% 准确）
function searchCity(query) {
  const q = query.trim().toLowerCase()
  if (!q) return []

  // 精确匹配优先，再模糊匹配
  const exact = []
  const partial = []

  for (const [name, province, lat, lon] of CHINA_CITIES) {
    if (name.toLowerCase() === q) {
      exact.push({ name, province, lat, lon })
    } else if (name.toLowerCase().includes(q) || province.toLowerCase().includes(q)) {
      partial.push({ name, province, lat, lon })
    }
  }

  return [...exact, ...partial].slice(0, 6)
}

// 中文天气描述 → WMO weather code（用于动态背景特效）
function zhWeatherToCode(desc) {
  if (!desc) return 0
  if (/暴雪/.test(desc)) return 75
  if (/大雪/.test(desc)) return 75
  if (/中雪/.test(desc)) return 73
  if (/小雪|雨夹雪|阵雪/.test(desc)) return 71
  if (/暴雨|大暴雨/.test(desc)) return 82
  if (/大雨/.test(desc)) return 65
  if (/中雨/.test(desc)) return 63
  if (/小雨|阵雨|毛毛雨/.test(desc)) return 61
  if (/雷/.test(desc)) return 95
  if (/冻雨|冰/.test(desc)) return 66
  if (/雾|霾/.test(desc)) return 45
  if (/扬沙|沙尘|浮尘/.test(desc)) return 45
  if (/阴/.test(desc)) return 3
  if (/多云/.test(desc)) return 3
  if (/少云|晴间多云/.test(desc)) return 2
  if (/晴/.test(desc)) return 0
  return 2
}

// ========== 数据源 1：中国气象局官网 weather.cma.cn ==========

// 省份名 → CMA API 省份代码
const PROVINCE_CMA_CODE = {
  '北京市': 'ABJ', '上海市': 'ASH', '天津市': 'ATJ', '重庆市': 'ACQ',
  '河北省': 'AHE', '山西省': 'ASX', '内蒙古': 'ANM', '辽宁省': 'ALN',
  '吉林省': 'AJL', '黑龙江省': 'AHL', '江苏省': 'AJS', '浙江省': 'AZJ',
  '安徽省': 'AAH', '福建省': 'AFJ', '江西省': 'AJX', '山东省': 'ASD',
  '河南省': 'AHA', '湖北省': 'AHB', '湖南省': 'AHN', '广东省': 'AGD',
  '广西': 'AGX', '海南省': 'AHI', '四川省': 'ASC', '贵州省': 'AGZ',
  '云南省': 'AYN', '西藏': 'AXZ', '陕西省': 'ASN', '甘肃省': 'AGS',
  '青海省': 'AQH', '宁夏': 'ANX', '新疆': 'AXJ', '香港': 'AXG',
  '澳门': 'AAM', '台湾': 'ATW',
}

// 站点 ID 缓存（省份 → { 城市名: 站点ID }）
const stationCache = {}

// 根据城市名和省份查找气象站 ID
async function findStationId(cityName, province) {
  const provCode = PROVINCE_CMA_CODE[province]
  if (!provCode) return null

  // 已缓存该省份的站点列表
  if (stationCache[provCode]) {
    return stationCache[provCode][cityName] || null
  }

  // 从 CMA API 获取该省份所有站点
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4000)
  try {
    const res = await fetch(`/cma-weather/api/dict/province/${provCode}`, { signal: ctrl.signal })
    const data = await res.json()
    if (data.code !== 0 || !data.data) return null

    // 解析："54401,张家口|54602,保定|..."
    const map = {}
    for (const entry of data.data.split('|')) {
      const commaIdx = entry.indexOf(',')
      if (commaIdx > 0) {
        const stationId = entry.substring(0, commaIdx)
        const name = entry.substring(commaIdx + 1)
        // 同名站点只保留第一个（通常是主站）
        if (!map[name]) map[name] = stationId
      }
    }
    stationCache[provCode] = map
    return map[cityName] || null
  } catch { return null }
  finally { clearTimeout(timer) }
}

// 从中国气象局获取天气
async function fetchFromCMA(cityName, province) {
  const stationId = await findStationId(cityName, province)
  if (!stationId) return null

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 5000)
  try {
    const res = await fetch(`/cma-weather/api/weather/view?stationid=${stationId}`, { signal: ctrl.signal })
    const data = await res.json()
    if (data.code !== 0 || !data.data?.now) return null

    const now = data.data.now
    const today = data.data.daily?.[0]

    // 根据当前时段取白天/夜间天气描述
    const hour = new Date().getHours()
    const weatherDesc = today
      ? (hour >= 18 || hour < 6 ? today.nightText : today.dayText)
      : ''

    return {
      temperature: now.temperature,
      feelsLike: now.feelst,
      humidity: now.humidity,
      weathercode: zhWeatherToCode(weatherDesc),
      windspeed: now.windSpeed,
      winddirection: now.windDirectionDegree,
      weatherDesc,
      windDirectionText: now.windDirection || '',
      windScale: now.windScale || '',
      pressure: now.pressure,
      precipitation: now.precipitation,
    }
  } catch { return null }
  finally { clearTimeout(timer) }
}

// ========== 数据源 2：Open-Meteo（保底回退） ==========

async function fetchFromOpenMeteo(lat, lon) {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,apparent_temperature&timezone=auto`
  )
  const data = await res.json()
  if (!data.current) return null
  return {
    temperature: data.current.temperature_2m,
    feelsLike: data.current.apparent_temperature,
    humidity: data.current.relative_humidity_2m,
    weathercode: data.current.weather_code,
    windspeed: data.current.wind_speed_10m,
    winddirection: data.current.wind_direction_10m,
    weatherDesc: '',
  }
}

// 获取天气：中国气象局 → Open-Meteo
async function fetchWeatherData(cityName, province, lat, lon) {
  // 1. 中国气象局官网（最准确的实时观测数据）
  try {
    const w = await fetchFromCMA(cityName, province)
    if (w) return w
  } catch { /* CMA 失败 */ }
  // 2. Open-Meteo（最终回退）
  try {
    const w = await fetchFromOpenMeteo(lat, lon)
    if (w) {
      w.weatherDesc = getWeatherInfo(w.weathercode).label
      return w
    }
  } catch { /* 全部失败 */ }
  return null
}

// 浏览器 GPS 定位（低精度快速模式）
function browserGeolocate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('不支持'))
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      reject,
      { timeout: 3000, enableHighAccuracy: false, maximumAge: 600000 }
    )
  })
}

// 本地反向地理编码：在城市数据库中找最近的城市（无需网络请求）
function findNearestCity(lat, lon) {
  let minDist = Infinity
  let nearest = null
  for (const [name, province, clat, clon] of CHINA_CITIES) {
    const dlat = lat - clat
    const dlon = lon - clon
    const dist = dlat * dlat + dlon * dlon
    if (dist < minDist) {
      minDist = dist
      nearest = { name, province, lat: clat, lon: clon }
    }
  }
  return nearest
}

// 默认城市
const DEFAULT_CITY = { name: '长沙', province: '湖南省', lat: 28.23, lon: 112.94 }

export default function WeatherCard() {
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [cityInfo, setCityInfo] = useState({ name: '', province: '' })
  const [time, setTime] = useState(new Date())
  const [locating, setLocating] = useState(false)

  // 城市搜索相关
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const inputRef = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  // 加载某个城市的天气（中国气象局 → Open-Meteo）
  const loadWeather = async (city) => {
    setLoading(true)
    try {
      const w = await fetchWeatherData(city.name, city.province || '', city.lat, city.lon)
      if (w) setWeather(w)
    } catch (err) {
      console.error('Weather fetch failed:', err)
    } finally {
      setLoading(false)
    }
  }

  // 初始加载
  useEffect(() => {
    const init = async () => {
      const saved = getSavedCity()
      if (saved) {
        setCityInfo({ name: saved.name, province: saved.province || '' })
        loadWeather(saved)
        return
      }

      // 无缓存：快速 GPS → 本地找最近城市（无网络请求）
      try {
        setLocating(true)
        const coords = await browserGeolocate()
        const nearest = findNearestCity(coords.lat, coords.lon)
        if (nearest) {
          setCityInfo({ name: nearest.name, province: nearest.province })
          saveCity(nearest)
          setLocating(false)
          loadWeather(nearest)
          return
        }
      } catch { /* GPS 失败 */ }
      setLocating(false)

      // 最终回退
      setCityInfo({ name: DEFAULT_CITY.name, province: DEFAULT_CITY.province })
      saveCity(DEFAULT_CITY)
      loadWeather(DEFAULT_CITY)
    }
    init()
  }, [])

  // 搜索（本地数据库，即时响应）
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return }
    setSearchResults(searchCity(searchQuery.trim()))
  }, [searchQuery])

  // 聚焦搜索框
  useEffect(() => {
    if (showSearch && inputRef.current) inputRef.current.focus()
  }, [showSearch])

  // 手动重新 GPS 定位
  const handleRelocate = async () => {
    setShowSearch(false)
    setLocating(true)
    try {
      const coords = await browserGeolocate()
      const nearest = findNearestCity(coords.lat, coords.lon)
      if (nearest) {
        setCityInfo({ name: nearest.name, province: nearest.province })
        saveCity(nearest)
        loadWeather(nearest)
      }
    } catch {
      alert('定位失败，请在浏览器中允许位置权限，或手动搜索城市')
    } finally {
      setLocating(false)
    }
  }

  const handleSelectCity = async (city) => {
    setShowSearch(false)
    setSearchQuery('')
    setSearchResults([])
    setCityInfo({ name: city.name, province: city.province })
    saveCity(city)
    loadWeather(city)
  }

  const wmoInfo = weather ? getWeatherInfo(weather.weathercode) : { label: '加载中', type: 'clear' }
  // 用中国气象局返回的中文天气描述，动效类型仍用 WMO 映射
  const info = { ...wmoInfo, label: weather?.weatherDesc || wmoInfo.label }
  const hour = time.getHours()
  const isNight = hour < 6 || hour >= 19
  const t = isNight ? 'dark' : 'light'

  const textPrimary = t === 'dark' ? 'text-parchment-100' : 'text-ink-900'
  const textSecondary = t === 'dark' ? 'text-parchment-400' : 'text-ink-500'
  const textMuted = t === 'dark' ? 'text-parchment-500' : 'text-ink-400'
  const statBg = t === 'dark' ? 'bg-white/5' : 'bg-black/[0.03]'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={`relative overflow-hidden border border-parchment-300/50 ${weatherBg(info.type, isNight)}`}
    >
      {/* Dynamic weather background effect */}
      <WeatherEffect type={info.type} />

      {/* Content */}
      <div className="relative z-10 p-5">
        {/* Row 1: City + Date + weather label */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <button
              onClick={() => setShowSearch(true)}
              className={`flex items-center gap-1 text-[12px] font-sans font-medium hover:opacity-70 transition-opacity ${textPrimary}`}
              title="点击切换城市"
            >
              <MapPin size={11} className={textMuted} />
              {locating ? '定位中...' : (cityInfo.name || '选择城市')}
              {cityInfo.province && !locating && (
                <span className={`text-[10px] font-normal ${textMuted}`}>{cityInfo.province}</span>
              )}
            </button>
            <p className={`text-[10px] font-sans mt-0.5 ${textMuted}`}>
              {time.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', weekday: 'short' })}
            </p>
          </div>
          <span className={`text-[13px] font-sans font-medium ${textSecondary}`}>
            {info.label}
          </span>
        </div>

        {/* City search panel */}
        <AnimatePresence>
          {showSearch && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-x-0 top-0 z-30 bg-parchment-50 border border-parchment-300/60 shadow-lg m-2 rounded-sm"
            >
              <div className="flex items-center gap-2 px-3 py-2 border-b border-parchment-300/40">
                <Search size={13} className="text-ink-400 flex-shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="搜索城市名..."
                  className="flex-1 bg-transparent text-[13px] font-sans text-ink-900 outline-none placeholder:text-ink-300"
                />
                <button
                  onClick={() => { setShowSearch(false); setSearchQuery(''); setSearchResults([]) }}
                  className="text-[11px] font-sans text-ink-400 hover:text-ink-700"
                >
                  取消
                </button>
              </div>

              {/* GPS 自动定位按钮 */}
              <button
                onClick={handleRelocate}
                disabled={locating}
                className="w-full text-left px-3 py-2 text-[12px] font-sans text-accent hover:bg-parchment-200/60 transition-colors flex items-center gap-1.5 border-b border-parchment-300/30"
              >
                <MapPin size={12} />
                {locating ? '正在定位...' : '自动定位当前位置'}
              </button>

              <div className="max-h-[160px] overflow-y-auto">
                {searchResults.length === 0 && searchQuery.trim() && (
                  <p className="px-3 py-2 text-[12px] font-sans text-ink-400">未找到该城市</p>
                )}
                {searchResults.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelectCity(r)}
                    className="w-full text-left px-3 py-2 text-[12px] font-sans text-ink-700 hover:bg-parchment-200/60 transition-colors flex justify-between items-center"
                  >
                    <span>
                      {r.name}
                      {r.province && <span className="text-ink-400 ml-1">{r.province}</span>}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Row 2: Temperature hero */}
        {loading ? (
          <div className={`py-3 text-center text-[13px] font-sans italic ${textMuted}`}>
            获取天气中...
          </div>
        ) : weather ? (
          <>
            <div className="flex items-end gap-1 mb-1">
              <span className={`font-sans text-[3rem] leading-none font-extralight tracking-tight ${textPrimary}`}>
                {weather.temperature.toFixed(1)}
              </span>
              <span className={`text-base font-sans mb-1 ml-0.5 ${textSecondary}`}>°C</span>
            </div>

            {/* Feels like */}
            <p className={`text-[12px] font-sans mb-4 ${textMuted}`}>
              <Thermometer size={11} className="inline -mt-px mr-1" />
              体感 <span className="font-sans">{weather.feelsLike.toFixed(1)}</span>°C
            </p>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2">
              <div className={`${statBg} rounded-sm px-2.5 py-2 text-center`}>
                <Wind size={13} className={`mx-auto mb-1 ${textMuted}`} />
                <p className={`text-[13px] font-sans font-medium ${textPrimary}`}>
                  {weather.windspeed}
                </p>
                <p className={`text-[10px] font-sans ${textMuted}`}>km/h {windDir(weather.winddirection)}</p>
              </div>
              <div className={`${statBg} rounded-sm px-2.5 py-2 text-center`}>
                <Droplets size={13} className={`mx-auto mb-1 ${textMuted}`} />
                <p className={`text-[13px] font-sans font-medium ${textPrimary}`}>
                  {weather.humidity}%
                </p>
                <p className={`text-[10px] font-sans ${textMuted}`}>湿度</p>
              </div>
              <div className={`${statBg} rounded-sm px-2.5 py-2 text-center`}>
                <Eye size={13} className={`mx-auto mb-1 ${textMuted}`} />
                <p className={`text-[13px] font-sans font-medium ${textPrimary}`}>
                  {windDir(weather.winddirection)}
                </p>
                <p className={`text-[10px] font-sans ${textMuted}`}>风向</p>
              </div>
            </div>
          </>
        ) : (
          <div className={`py-3 text-center text-[13px] font-sans ${textMuted}`}>天气数据不可用</div>
        )}
      </div>

      {/* Bottom accent line */}
      <div className={`absolute bottom-0 left-0 right-0 h-[2px] ${isNight ? 'bg-accent/25' : 'bg-accent/15'}`} />
    </motion.div>
  )
}
