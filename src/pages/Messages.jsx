import { useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Send, ArrowLeft, MessageCircle, ImageIcon, Trash2, AlertTriangle } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { messageApi } from '../api/message'
import { friendApi } from '../api/friend'
import api from '../api/auth'

function formatTime(str) {
  if (!str) return ''
  const d = new Date(str)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
}

export default function Messages() {
  const [searchParams] = useSearchParams()
  const [conversations, setConversations] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [unfriendPopup, setUnfriendPopup] = useState(null)
  const [countdown, setCountdown] = useState(5)
  const chatEndRef = useRef(null)
  const fileInputRef = useRef(null)

  const fetchConversations = useCallback(async () => {
    try {
      const { data: res } = await messageApi.conversations()
      if (res.code === 200) setConversations(res.data || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    fetchConversations()
    const interval = setInterval(fetchConversations, 5000)
    return () => clearInterval(interval)
  }, [fetchConversations])

  useEffect(() => {
    const chatId = searchParams.get('chat')
    if (!chatId) return
    if (selectedUser && String(selectedUser.otherUserId) === chatId) return

    // Try to find in existing conversations first
    const conv = conversations.find(c => String(c.otherUserId) === chatId)
    if (conv) {
      setSelectedUser(conv)
      return
    }

    // No existing conversation — fetch friend profile to open a new chat
    if (!loading) {
      friendApi.getFriendProfile(chatId).then(({ data: res }) => {
        if (res.code === 200 && res.data) {
          setSelectedUser({
            otherUserId: Number(chatId),
            otherNickname: res.data.nickname || res.data.username,
            otherAvatar: res.data.avatar,
            otherRemark: res.data.remark,
          })
        }
      }).catch(() => {})
    }
  }, [searchParams, conversations, loading])

  const fetchMessages = useCallback(async (userId) => {
    try {
      const { data: res } = await messageApi.conversationMessages(userId)
      if (res.code === 200) setMessages(res.data || [])
    } catch (e) { console.error(e) }
  }, [])

  const emitMessageBadge = (convList, clearUserId) => {
    const remaining = (convList || conversations).reduce((sum, c) => {
      if (clearUserId && c.otherUserId === clearUserId) return sum
      return sum + Number(c.unreadCount || 0)
    }, 0)
    window.dispatchEvent(new CustomEvent('badge:update', {
      detail: { type: 'dot', path: '/dashboard/messages', show: remaining > 0 }
    }))
  }

  useEffect(() => {
    if (!selectedUser) return
    fetchMessages(selectedUser.otherUserId)
    messageApi.markRead(selectedUser.otherUserId).then(() => {
      emitMessageBadge(null, selectedUser.otherUserId)
    }).catch(() => {})
    const interval = setInterval(() => fetchMessages(selectedUser.otherUserId), 3000)
    return () => clearInterval(interval)
  }, [selectedUser, fetchMessages])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!unfriendPopup) return
    setCountdown(5)
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer)
          messageApi.ackUnfriend(unfriendPopup.otherUserId).then(() => {
            setUnfriendPopup(null)
            fetchConversations()
          })
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [unfriendPopup, fetchConversations])

  const handleSend = async (content, contentType = 'TEXT') => {
    if (!content?.trim() || !selectedUser || sending) return
    setSending(true)
    try {
      const { data: res } = await messageApi.send(selectedUser.otherUserId, content.trim(), contentType)
      if (res.code === 200) {
        setInput('')
        fetchMessages(selectedUser.otherUserId)
        fetchConversations()
      } else {
        alert(res.message)
      }
    } catch (e) { console.error(e) }
    finally { setSending(false) }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    if (!isImage && !isVideo) { alert('仅支持图片或视频文件'); return }
    const formData = new FormData()
    formData.append('file', file)
    try {
      const { data: res } = await api.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      if (res.code === 200) {
        handleSend(res.data.url, isImage ? 'IMAGE' : 'VIDEO')
      } else { alert(res.message) }
    } catch (err) { alert('上传失败') }
    finally { e.target.value = '' }
  }

  const handleDeleteRecords = async () => {
    if (!selectedUser) return
    if (!confirm('确定清除与该好友的所有聊天记录？')) return
    try {
      const { data: res } = await messageApi.deleteRecords(selectedUser.otherUserId)
      if (res.code === 200) { setMessages([]); fetchConversations() }
    } catch (e) { console.error(e) }
  }

  const handleConversationClick = (conv) => {
    if (conv.lastContentType === 'SYSTEM_UNFRIEND') {
      setUnfriendPopup(conv)
      return
    }
    setSelectedUser(conv)
    messageApi.markRead(conv.otherUserId)
    setConversations(prev => {
      const next = prev.map(c =>
        c.otherUserId === conv.otherUserId ? { ...c, unreadCount: 0 } : c
      )
      return next
    })
    emitMessageBadge(null, conv.otherUserId)
  }

  const renderMessageContent = (msg) => {
    if (msg.contentType === 'IMAGE') {
      return (
        <div>
          <img src={msg.content} alt="图片" className="max-w-[240px] max-h-[200px] rounded cursor-pointer" onClick={() => window.open(msg.content, '_blank')} />
          <div className={`text-[10px] mt-1 ${msg.isMine ? 'text-bronze/50' : 'text-ink-300'}`}>{formatTime(msg.createdAt)}</div>
        </div>
      )
    }
    if (msg.contentType === 'VIDEO') {
      return (
        <div>
          <video src={msg.content} controls className="max-w-[280px] max-h-[200px] rounded" />
          <div className={`text-[10px] mt-1 ${msg.isMine ? 'text-bronze/50' : 'text-ink-300'}`}>{formatTime(msg.createdAt)}</div>
        </div>
      )
    }
    return (
      <div>
        <div className="whitespace-pre-wrap break-words">{msg.content}</div>
        <div className={`text-[10px] mt-1 ${msg.isMine ? 'text-bronze/50' : 'text-ink-300'}`}>{formatTime(msg.createdAt)}</div>
      </div>
    )
  }

  const filtered = conversations.filter(c =>
    !searchKeyword || (c.otherNickname || c.otherRemark || '').toLowerCase().includes(searchKeyword.toLowerCase())
  )

  return (
    <DashboardLayout>
      <div>
        <div className="mb-6">
          <h1 className="font-display text-2xl text-ink-900">私信</h1>
          <p className="text-[13px] font-sans text-ink-400 mt-1">与好友的私信对话</p>
        </div>

        <div className="flex border border-parchment-300/50 rounded-sm overflow-hidden shadow-sm" style={{ height: 'calc(100vh - 220px)' }}>
          {/* Left: Conversation list */}
          <div className={`w-full md:w-[320px] flex-shrink-0 border-r-2 border-parchment-300 bg-parchment-50 flex flex-col ${selectedUser ? 'hidden md:flex' : 'flex'}`}>
            <div className="p-3 border-b border-parchment-300/30">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-300" />
                <input
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="搜索对话..."
                  className="w-full pl-9 pr-3 py-2 text-[13px] font-sans bg-white border border-parchment-300 focus:border-bronze focus:outline-none transition-colors"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="py-12 text-center text-[13px] text-ink-400">加载中...</div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-[13px] text-ink-400">暂无对话</div>
              ) : filtered.map(conv => {
                const isActive = selectedUser?.otherUserId === conv.otherUserId
                const displayName = conv.otherRemark || conv.otherNickname
                const preview = conv.lastContentType === 'IMAGE' ? '[图片]' :
                                conv.lastContentType === 'VIDEO' ? '[视频]' :
                                conv.lastContentType === 'SYSTEM_UNFRIEND' ? '对方已解除好友关系' :
                                conv.lastContent
                return (
                  <div
                    key={conv.otherUserId}
                    onClick={() => handleConversationClick(conv)}
                    className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-all duration-200 border-b border-parchment-200/30 ${
                      isActive
                        ? 'bg-bronze/10 border-l-[3px] border-l-bronze pl-[13px]'
                        : 'hover:bg-parchment-100 border-l-[3px] border-l-transparent pl-[13px]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-bronze/10 flex items-center justify-center text-bronze text-sm font-medium flex-shrink-0 overflow-hidden">
                      {conv.otherAvatar ? <img src={conv.otherAvatar} className="w-full h-full object-cover rounded-full" /> : (displayName || '?')[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <span className={`text-[13px] font-sans truncate ${isActive ? 'font-semibold text-bronze' : 'font-medium text-ink-900'}`}>{displayName}</span>
                        <span className="text-[11px] text-ink-300 flex-shrink-0 ml-2">{formatTime(conv.lastTime)}</span>
                      </div>
                      <p className="text-[12px] text-ink-400 truncate mt-0.5">{preview}</p>
                    </div>
                    {Number(conv.unreadCount) > 0 && (
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                        {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right: Chat window */}
          <div className={`flex-1 flex flex-col bg-white ${selectedUser ? 'flex' : 'hidden md:flex'}`}>
            {!selectedUser ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageCircle size={48} className="mx-auto text-ink-200 mb-3" />
                  <p className="text-[14px] text-ink-400">选择一个对话开始聊天</p>
                </div>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-parchment-300/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button onClick={() => setSelectedUser(null)} className="md:hidden p-1 text-ink-400 hover:text-ink-700">
                      <ArrowLeft size={18} />
                    </button>
                    <span className="font-sans font-medium text-[14px] text-ink-900">
                      {selectedUser.otherRemark || selectedUser.otherNickname}
                    </span>
                  </div>
                  <button onClick={handleDeleteRecords} className="p-2 text-ink-400 hover:text-red-500 transition-colors" title="清除聊天记录">
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-[#f7f5f0]">
                  {messages.map(msg => {
                    if (msg.contentType === 'SYSTEM_UNFRIEND') {
                      return <div key={msg.id} className="text-center text-[12px] text-ink-400 py-2 italic">{msg.content}</div>
                    }
                    return (
                      <div key={msg.id} className={`flex ${msg.isMine ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[70%] px-3 py-2 rounded text-[13px] font-sans ${
                          msg.isMine ? 'bg-bronze/15 text-ink-900' : 'bg-white border border-parchment-300/40 text-ink-800'
                        }`}>
                          {renderMessageContent(msg)}
                        </div>
                      </div>
                    )
                  })}
                  <div ref={chatEndRef} />
                </div>

                <div className="px-4 py-3 border-t border-parchment-300/50">
                  <div className="flex gap-2 items-center">
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileUpload} />
                    <button onClick={() => fileInputRef.current?.click()} className="p-2 text-ink-400 hover:text-bronze transition-colors" title="发送图片/视频">
                      <ImageIcon size={18} />
                    </button>
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend(input)}
                      placeholder="输入消息..."
                      className="flex-1 px-3 py-2 text-[13px] font-sans bg-white border border-parchment-300 focus:border-bronze focus:outline-none transition-colors"
                    />
                    <button
                      onClick={() => handleSend(input)}
                      disabled={sending || !input.trim()}
                      className="px-4 py-2 bg-bronze text-white hover:bg-bronze/80 transition-colors disabled:opacity-40 rounded-sm"
                    >
                      <Send size={14} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Unfriend 5s popup */}
        <AnimatePresence>
          {unfriendPopup && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white p-8 w-[340px] shadow-2xl text-center"
              >
                <AlertTriangle size={40} className="mx-auto text-amber-500 mb-4" />
                <h3 className="font-display text-lg text-ink-900 mb-2">好友关系已解除</h3>
                <p className="text-[13px] text-ink-500 mb-1">{unfriendPopup.otherNickname} 已将你移出好友列表</p>
                <p className="text-[12px] text-ink-400 mb-6">聊天记录将被清除</p>
                <div className="w-12 h-12 rounded-full bg-parchment-100 flex items-center justify-center mx-auto">
                  <span className="font-display text-xl text-bronze">{countdown}</span>
                </div>
                <p className="text-[11px] text-ink-300 mt-3">{countdown}秒后自动关闭</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  )
}
