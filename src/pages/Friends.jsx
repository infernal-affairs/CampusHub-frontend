import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, UserPlus, UserCheck, UserX, Edit3, Trash2, MessageCircle, X, Check, Clock, ChevronRight } from 'lucide-react'
import DashboardLayout from '../components/DashboardLayout'
import { friendApi } from '../api/friend'
import { useNavigate } from 'react-router-dom'

export default function Friends() {
  const [tab, setTab] = useState('friends')
  const [friends, setFriends] = useState([])
  const [requests, setRequests] = useState([])
  const [sentRequests, setSentRequests] = useState([])
  const [searchKeyword, setSearchKeyword] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [loading, setLoading] = useState(true)
  const [profileModal, setProfileModal] = useState(null)
  const [remarkModal, setRemarkModal] = useState(null)
  const [remarkValue, setRemarkValue] = useState('')
  const navigate = useNavigate()

  const fetchFriends = useCallback(async () => {
    try {
      const { data: res } = await friendApi.getFriendList()
      if (res.code === 200) setFriends(res.data || [])
    } catch (e) { console.error(e) }
  }, [])

  const fetchRequests = useCallback(async () => {
    try {
      const [recv, sent] = await Promise.all([
        friendApi.getReceivedRequests(),
        friendApi.getSentRequests(),
      ])
      if (recv.data.code === 200) setRequests(recv.data.data || [])
      if (sent.data.code === 200) setSentRequests(sent.data.data || [])
    } catch (e) { console.error(e) }
  }, [])

  useEffect(() => {
    Promise.all([fetchFriends(), fetchRequests()]).finally(() => setLoading(false))
  }, [fetchFriends, fetchRequests])

  const handleSearch = async () => {
    if (!searchKeyword.trim()) return
    setSearching(true)
    try {
      const { data: res } = await friendApi.search(searchKeyword.trim())
      if (res.code === 200) setSearchResults(res.data || [])
    } catch (e) { console.error(e) }
    finally { setSearching(false) }
  }

  const handleAddFriend = async (userId) => {
    try {
      const { data: res } = await friendApi.sendRequest(userId)
      if (res.code === 200) {
        setSearchResults(prev => prev.map(u => u.userId === userId ? { ...u, hasPendingRequest: true } : u))
        fetchRequests()
      } else {
        alert(res.message)
      }
    } catch (e) { console.error(e) }
  }

  const emitFriendBadge = (remaining) => {
    window.dispatchEvent(new CustomEvent('badge:update', {
      detail: { type: 'dot', path: '/dashboard/friends', show: remaining > 0 }
    }))
  }

  const handleAccept = async (id) => {
    try {
      const { data: res } = await friendApi.acceptRequest(id)
      if (res.code === 200) {
        const remaining = requests.filter(r => r.id !== id).length
        emitFriendBadge(remaining)
        fetchRequests(); fetchFriends()
      }
    } catch (e) { console.error(e) }
  }

  const handleReject = async (id) => {
    try {
      const { data: res } = await friendApi.rejectRequest(id)
      if (res.code === 200) {
        const remaining = requests.filter(r => r.id !== id).length
        emitFriendBadge(remaining)
        fetchRequests()
      }
    } catch (e) { console.error(e) }
  }

  const handleDelete = async (friendId) => {
    if (!confirm('确定要删除该好友吗？聊天记录将被清除。')) return
    try {
      const { data: res } = await friendApi.deleteFriend(friendId)
      if (res.code === 200) fetchFriends()
    } catch (e) { console.error(e) }
  }

  const handleViewProfile = async (friendId) => {
    try {
      const { data: res } = await friendApi.getFriendProfile(friendId)
      if (res.code === 200) setProfileModal(res.data)
    } catch (e) { console.error(e) }
  }

  const openRemarkModal = (friend) => {
    setRemarkModal(friend)
    setRemarkValue(friend.remark || '')
  }

  const handleSaveRemark = async () => {
    if (!remarkModal) return
    try {
      const { data: res } = await friendApi.updateRemark(remarkModal.friendId, remarkValue)
      if (res.code === 200) { fetchFriends(); setRemarkModal(null) }
    } catch (e) { console.error(e) }
  }

  const tabs = [
    { key: 'friends', label: '好友列表', count: friends.length },
    { key: 'requests', label: '好友申请', count: requests.length },
    { key: 'search', label: '搜索用户' },
  ]

  return (
    <DashboardLayout>
      <div>
        <div className="mb-8">
          <h1 className="font-display text-2xl text-ink-900">好友</h1>
          <p className="text-[13px] font-sans text-ink-400 mt-1">管理好友关系，搜索并添加新好友</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-parchment-300/50">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-[13px] font-sans transition-all duration-200 border-b-2 ${
                tab === t.key
                  ? 'border-accent text-accent font-medium'
                  : 'border-transparent text-ink-400 hover:text-ink-700'
              }`}
            >
              {t.label}
              {t.count > 0 && <span className="ml-1.5 px-1.5 py-0.5 text-[11px] bg-parchment-200 rounded-full">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* Friends list */}
        {tab === 'friends' && (
          <div className="space-y-3">
            {friends.length === 0 ? (
              <div className="py-16 text-center text-[13px] text-ink-400">暂无好友，去搜索用户添加吧</div>
            ) : friends.map((f, idx) => (
              <motion.div
                key={f.friendId}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                className="flex items-center gap-4 p-4 bg-parchment-50 border border-parchment-300/50 hover:border-accent/20 transition-all duration-300"
              >
                <div
                  className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent text-sm font-medium overflow-hidden cursor-pointer"
                  onClick={() => handleViewProfile(f.friendId)}
                >
                  {f.avatar ? <img src={f.avatar} className="w-full h-full object-cover rounded-full" /> : (f.remark || f.nickname || '?')[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-sans font-medium text-ink-900 truncate">
                    {f.remark || f.nickname}
                    {f.remark && <span className="ml-2 text-[12px] text-ink-400 font-normal">({f.nickname})</span>}
                  </p>
                  <p className="text-[12px] text-ink-400">@{f.username}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/dashboard/messages?chat=${f.friendId}`)}
                    className="p-2 text-ink-400 hover:text-accent transition-colors"
                    title="发消息"
                  >
                    <MessageCircle size={16} />
                  </button>
                  <button
                    onClick={() => openRemarkModal(f)}
                    className="p-2 text-ink-400 hover:text-accent transition-colors"
                    title="编辑备注"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(f.friendId)}
                    className="p-2 text-ink-400 hover:text-red-500 transition-colors"
                    title="删除好友"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Friend requests */}
        {tab === 'requests' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-[12px] font-sans text-ink-400 uppercase tracking-widest mb-3">收到的申请</h3>
              {requests.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-ink-400">暂无待处理申请</div>
              ) : requests.map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex items-center gap-4 p-4 bg-parchment-50 border border-parchment-300/50 mb-2"
                >
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent text-sm font-medium overflow-hidden">
                    {r.fromAvatar ? <img src={r.fromAvatar} className="w-full h-full object-cover rounded-full" /> : (r.fromNickname || '?')[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-sans font-medium text-ink-900">{r.fromNickname}</p>
                    <p className="text-[12px] text-ink-400">@{r.fromUsername}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAccept(r.id)}
                      className="px-3 py-1.5 text-[12px] font-sans bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
                    >
                      <Check size={14} className="inline mr-1" />同意
                    </button>
                    <button
                      onClick={() => handleReject(r.id)}
                      className="px-3 py-1.5 text-[12px] font-sans bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                    >
                      <X size={14} className="inline mr-1" />拒绝
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>

            <div>
              <h3 className="text-[12px] font-sans text-ink-400 uppercase tracking-widest mb-3">我发出的申请</h3>
              {sentRequests.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-ink-400">暂无发出的申请</div>
              ) : sentRequests.map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex items-center gap-4 p-4 bg-parchment-50 border border-parchment-300/50 mb-2"
                >
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent text-sm font-medium overflow-hidden">
                    {r.toAvatar ? <img src={r.toAvatar} className="w-full h-full object-cover rounded-full" /> : (r.toNickname || '?')[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-sans font-medium text-ink-900">{r.toNickname}</p>
                    <p className="text-[12px] text-ink-400">@{r.toUsername}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-[11px] font-sans ${
                    r.status === 'PENDING' ? 'text-yellow-600 bg-yellow-50' :
                    r.status === 'ACCEPTED' ? 'text-green-700 bg-green-50' :
                    'text-red-500 bg-red-50'
                  }`}>
                    {r.status === 'PENDING' ? '待处理' : r.status === 'ACCEPTED' ? '已同意' : '已拒绝'}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Search */}
        {tab === 'search' && (
          <div>
            <div className="flex gap-3 mb-6">
              <input
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="输入用户名、昵称、学号、工号或手机号搜索..."
                className="flex-1 px-4 py-2.5 text-[13px] font-sans bg-white border border-parchment-300 focus:border-accent focus:outline-none transition-colors"
              />
              <button
                onClick={handleSearch}
                disabled={searching}
                className="px-5 py-2.5 bg-ink-900 text-parchment-100 text-[13px] font-sans hover:bg-ink-700 transition-colors disabled:opacity-50"
              >
                <Search size={14} className="inline mr-1" />{searching ? '搜索中...' : '搜索'}
              </button>
            </div>

            <div className="space-y-3">
              {searchResults.map((u, idx) => (
                <motion.div
                  key={u.userId}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex items-center gap-4 p-4 bg-parchment-50 border border-parchment-300/50"
                >
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent text-sm font-medium overflow-hidden">
                    {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover rounded-full" /> : (u.nickname || u.username || '?')[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-sans font-medium text-ink-900">{u.nickname || u.username}</p>
                    <div className="flex items-center gap-3 text-[12px] text-ink-400">
                      <span>@{u.username}</span>
                      {u.studentNo && <span>学号: {u.studentNo}</span>}
                      {u.staffNo && <span>工号: {u.staffNo}</span>}
                      {u.department && <span>{u.department}</span>}
                      {u.roles?.map(r => (
                        <span key={r} className={`px-1.5 py-0.5 text-[10px] ${
                          r === 'STUDENT' ? 'bg-amber-50 text-amber-600' : 'bg-teal-50 text-teal-600'
                        }`}>{r === 'STUDENT' ? '学生' : '组织者'}</span>
                      ))}
                    </div>
                  </div>
                  {u.isFriend ? (
                    <span className="px-3 py-1.5 text-[12px] font-sans text-green-700 bg-green-50">
                      <UserCheck size={14} className="inline mr-1" />已是好友
                    </span>
                  ) : u.hasPendingRequest ? (
                    <span className="px-3 py-1.5 text-[12px] font-sans text-yellow-600 bg-yellow-50">
                      <Clock size={14} className="inline mr-1" />申请中
                    </span>
                  ) : (
                    <button
                      onClick={() => handleAddFriend(u.userId)}
                      className="px-3 py-1.5 text-[12px] font-sans bg-accent/10 text-accent hover:bg-accent/20 transition-colors"
                    >
                      <UserPlus size={14} className="inline mr-1" />添加好友
                    </button>
                  )}
                </motion.div>
              ))}
              {searchResults.length === 0 && searchKeyword && !searching && (
                <div className="py-12 text-center text-[13px] text-ink-400">未找到匹配用户</div>
              )}
            </div>
          </div>
        )}

        {/* Profile modal */}
        <AnimatePresence>
          {profileModal && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
              onClick={() => setProfileModal(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white p-6 w-[360px] shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-display text-lg text-ink-900">好友资料</h3>
                  <button onClick={() => setProfileModal(null)} className="text-ink-400 hover:text-ink-700"><X size={18} /></button>
                </div>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center text-accent text-lg font-medium overflow-hidden">
                    {profileModal.avatar ? <img src={profileModal.avatar} className="w-full h-full object-cover rounded-full" /> : (profileModal.nickname || '?')[0]}
                  </div>
                  <div>
                    <p className="font-sans font-medium text-ink-900">{profileModal.nickname || profileModal.username}</p>
                    {profileModal.remark && <p className="text-[12px] text-ink-400">备注: {profileModal.remark}</p>}
                  </div>
                </div>
                <div className="space-y-2 text-[13px] font-sans">
                  <div className="flex justify-between py-1.5 border-b border-parchment-200">
                    <span className="text-ink-400">用户名</span>
                    <span className="text-ink-700">@{profileModal.username}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-parchment-200">
                    <span className="text-ink-400">性别</span>
                    <span className="text-ink-700">{profileModal.gender === 1 ? '男' : profileModal.gender === 2 ? '女' : '未设置'}</span>
                  </div>
                  {profileModal.studentNo && (
                    <div className="flex justify-between py-1.5 border-b border-parchment-200">
                      <span className="text-ink-400">学号</span>
                      <span className="text-ink-700">{profileModal.studentNo}</span>
                    </div>
                  )}
                  {profileModal.className && (
                    <div className="flex justify-between py-1.5 border-b border-parchment-200">
                      <span className="text-ink-400">班级</span>
                      <span className="text-ink-700">{profileModal.className}</span>
                    </div>
                  )}
                  {profileModal.staffNo && (
                    <div className="flex justify-between py-1.5 border-b border-parchment-200">
                      <span className="text-ink-400">工号</span>
                      <span className="text-ink-700">{profileModal.staffNo}</span>
                    </div>
                  )}
                  {profileModal.department && (
                    <div className="flex justify-between py-1.5 border-b border-parchment-200">
                      <span className="text-ink-400">部门</span>
                      <span className="text-ink-700">{profileModal.department}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1.5">
                    <span className="text-ink-400">角色</span>
                    <span className="text-ink-700">{profileModal.roles?.map(r => r === 'STUDENT' ? '学生' : '组织者').join(', ')}</span>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Remark modal */}
        <AnimatePresence>
          {remarkModal && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
              onClick={() => setRemarkModal(null)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white p-6 w-[320px] shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <h3 className="font-display text-lg text-ink-900 mb-4">编辑备注</h3>
                <input
                  value={remarkValue}
                  onChange={(e) => setRemarkValue(e.target.value)}
                  placeholder="输入好友备注"
                  className="w-full px-3 py-2 text-[13px] font-sans border border-parchment-300 focus:border-accent focus:outline-none mb-4"
                />
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setRemarkModal(null)} className="px-4 py-2 text-[13px] text-ink-500 hover:text-ink-700">取消</button>
                  <button onClick={handleSaveRemark} className="px-4 py-2 text-[13px] bg-ink-900 text-parchment-100 hover:bg-ink-700 transition-colors">保存</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  )
}
