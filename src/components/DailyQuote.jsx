import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Quote } from 'lucide-react'

const QUOTES = [
  { text: '学而不思则罔，思而不学则殆。', author: '《论语》' },
  { text: '博学之，审问之，慎思之，明辨之，笃行之。', author: '《中庸》' },
  { text: '千里之行，始于足下。', author: '老子' },
  { text: '知之者不如好之者，好之者不如乐之者。', author: '孔子' },
  { text: '路漫漫其修远兮，吾将上下而求索。', author: '屈原' },
  { text: '纸上得来终觉浅，绝知此事要躬行。', author: '陆游' },
  { text: '不积跬步，无以至千里。', author: '荀子' },
  { text: '业精于勤，荒于嬉；行成于思，毁于随。', author: '韩愈' },
  { text: '天行健，君子以自强不息。', author: '《周易》' },
  { text: '问渠那得清如许？为有源头活水来。', author: '朱熹' },
  { text: '少壮不努力，老大徒伤悲。', author: '《长歌行》' },
  { text: '读书破万卷，下笔如有神。', author: '杜甫' },
  { text: '三人行，必有我师焉。', author: '孔子' },
  { text: '非淡泊无以明志，非宁静无以致远。', author: '诸葛亮' },
  { text: '黑发不知勤学早，白首方悔读书迟。', author: '颜真卿' },
]

function getTodayQuote() {
  const today = new Date()
  const dayIndex = (today.getFullYear() * 366 + today.getMonth() * 31 + today.getDate()) % QUOTES.length
  return QUOTES[dayIndex]
}

export default function DailyQuote() {
  const [quote] = useState(getTodayQuote)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="relative bg-ink-900 border border-ink-800 p-5 overflow-hidden flex-1 flex flex-col justify-center"
    >
      {/* Decorative background */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(196,169,125,1) 8px, rgba(196,169,125,1) 9px)`,
        }}
      />

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <Quote size={12} className="text-bronze/60" />
          <span className="text-[10px] font-sans text-parchment-500 tracking-[0.15em] uppercase">每日一言</span>
        </div>

        <p className="font-serif text-[15px] text-parchment-200 leading-relaxed mb-2.5">
          {quote.text}
        </p>

        <p className="text-[11px] font-sans text-bronze/50 tracking-wide text-right">
          —— {quote.author}
        </p>
      </div>
    </motion.div>
  )
}
